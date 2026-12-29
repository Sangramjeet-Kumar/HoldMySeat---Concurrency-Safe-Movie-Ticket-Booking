const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { once } = require('node:events')
const { spawn } = require('node:child_process')
const { createServer } = require('node:net')
const mongoose = require('mongoose')

const dir = mkdtempSync(join(tmpdir(), 'holdmyseat-'))
process.env.DATA_DIR = dir
delete process.env.MONGO_CONNECTION_STRING
const { today } = require('../dist/scripts/seed-shows')
let server, base, show, mongo
const clock = Date.now

async function api(path, method = 'GET', cookie = '', data) {
  const res = await fetch(base + path, {
    method, headers: { cookie, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return {
    status: res.status,
    body: res.status === 204 ? null : await res.json(),
    cookie: res.headers.get('set-cookie')?.split(';')[0],
  }
}

before(async () => {
  // Opt in with the mongod executable. Never connect to the developer's database.
  if (process.env.TEST_MONGOD) {
    const probe = createServer().listen(0, '127.0.0.1')
    await once(probe, 'listening')
    const port = String(probe.address().port)
    probe.close()
    await once(probe, 'close')
    mongo = spawn(process.env.TEST_MONGOD, ['--dbpath', dir, '--bind_ip', '127.0.0.1', '--port', port],
      { windowsHide: true, stdio: 'ignore' })
    await once(mongo, 'spawn')
    process.env.MONGO_CONNECTION_STRING = 'mongodb://127.0.0.1:' + port + '/holdmyseat_test'
  }
  const { default: app } = require('../dist/app')
  const { connect } = require('../dist/store')
  await connect()
  Date.now = () => Date.parse('2026-12-30T10:00:00+05:30')
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1'
  const { body } = await api('/shows?movie=king&city=Mumbai&date=' + today(1))
  show = '/shows/' + body[0].id
})

after(async () => {
  Date.now = clock
  server?.close()
  if (mongo?.pid) {
    await mongoose.disconnect()
    if (mongo.exitCode === null) {
      const exited = once(mongo, 'exit')
      mongo.kill()
      await exited
    }
  }
  rmSync(dir, { recursive: true, maxRetries: 4 })
})

const guest = async () => (await api('/guest', 'POST')).cookie
const hold = (cookie, seats) => api(show + '/holds', 'POST', cookie, { seats, total: 1 })

test('catalogue, city and future shows agree', async () => {
  const { body } = await api('/catalog')
  assert.ok(body.movies.length >= 5)
  assert.equal(body.cities.length, 20)
  assert.equal((await api('/theaters?city=Mumbai')).body.length, 3)
  assert.equal((await api('/shows?city=Delhi&date=' + today(7))).body.length, 0)
  const slots = (await api('/shows?city=Mumbai&date=' + today())).body
  assert.ok(slots.length > 0 && slots.every(s => s.startsAt > Date.now()))
  assert.equal((await api('/shows/invalid')).status, 404)
})

test('invalid, repeated and unauthenticated seat claims fail', async () => {
  assert.equal((await hold('', ['A1'])).status, 401)
  const token = await guest()
  for (const seats of [[], ['E11'], ['A1','A1'], Array.from({length:11}, (_,i) => 'A' + (i+1))]) {
    assert.equal((await hold(token, seats)).status, 400)
  }
})

test('concurrent holds have one winner, confirmation is private and retry-safe', async () => {
  const cookies = await Promise.all([guest(), guest()])
  const results = await Promise.all(cookies.map(c => hold(c, ['A1', 'E2'])))
  assert.deepEqual(results.map(r => r.status).sort(), [201,409])
  const i = results.findIndex(r => r.status === 201)
  const winner = cookies[i], other = cookies[1-i]
  const path = show + '/holds/' + results[i].body.id
  assert.equal(results[i].body.total, 724.5)
  assert.deepEqual((await api(show)).body.held, ['A1','E2'])
  assert.equal((await api(path + '/confirm', 'POST', other)).status, 410)
  assert.equal((await api(path, 'DELETE', other)).status, 410)
  const first = await api(path + '/confirm', 'POST', winner)
  assert.equal(first.status, 200)
  assert.deepEqual((await api(path + '/confirm', 'POST', winner)).body, first.body)
  assert.equal((await api('/bookings', 'GET', winner)).body.length, 1)
  assert.equal((await api('/bookings', 'GET', other)).body.length, 0)
  assert.equal((await hold(other, ['A1','B1'])).status, 409)
  assert.deepEqual((await api(show)).body.booked, ['A1','E2'])
  assert.deepEqual((await api(show)).body.held, [])
})

test('release and expiry return seats to inventory', async () => {
  const a = await guest(), b = await guest()
  const first = await hold(a, ['D2'])
  assert.equal((await api(show + '/holds/' + first.body.id, 'DELETE', a)).status, 204)
  const second = await hold(b, ['D2'])
  assert.equal(second.status, 201)
  assert.equal(second.body.expires - Date.now(), 300000)
  const previous = Date.now
  try {
    Date.now = () => previous() + 300001
    assert.equal((await api(show + '/holds/' + second.body.id + '/confirm', 'POST', b)).status, 410)
    assert.equal((await hold(a, ['D2'])).status, 201)
  } finally { Date.now = previous }
})

test('guest upgrade, profile, logout and sign-in preserve bookings', async () => {
  const cookie = await guest()
  const seat = await hold(cookie, ['C4'])
  await api(show + '/holds/' + seat.body.id + '/confirm', 'POST', cookie)
  const data = { name: 'Tester', email: 'dev@example.test', password: 'test-password' }
  const user = await api('/signup', 'POST', cookie, data)
  assert.equal(user.body.password, undefined)
  assert.equal((await api('/signup', 'POST', '', data)).status, 409)
  assert.equal((await api('/me', 'PATCH', user.cookie, { name: 'Updated' })).body.name, 'Updated')
  await api('/logout', 'POST', user.cookie)
  assert.equal((await api('/me', 'GET', user.cookie)).body, null)
  assert.equal((await api('/login', 'POST', '', { ...data, password: 'incorrect' })).status, 401)
  const login = await api('/login', 'POST', '', data)
  assert.equal(login.body.name, 'Updated')
  assert.equal((await api('/bookings', 'GET', login.cookie)).body.length, 1)
})
