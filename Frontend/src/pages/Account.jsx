import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { request, useApi } from '../apis'
import { Status } from '../components/shared/UI'
import { Ticket } from './Booking'

function SignIn() {
  const { openAuth } = useAuth()
  return <Status title="Sign in to see your account">
    <button className="primary" onClick={() => openAuth('login')}>Sign In</button>
  </Status>
}

export function Profile() {
  const { user, openAuth } = useAuth()
  const client = useQueryClient()
  const navigate = useNavigate()
  if (!user) return <SignIn/>
  async function update(data) {
    try {
      const account = data ? await request('/me', 'PATCH', data) : await request('/logout', 'POST')
      client.removeQueries({ predicate: q => q.queryKey[0].startsWith('/shows/') || q.queryKey[0] === '/bookings' })
      client.setQueryData(['/me'], account)
      if (data) toast.success('Profile updated')
      else navigate('/')
    } catch (err) { toast.error(err.message) }
  }
  return <div className="wrap page checkout">
    <h1>My profile</h1>
    <form className="stack panel" key={user.id} onSubmit={e => {
      e.preventDefault()
      update(Object.fromEntries(new FormData(e.currentTarget)))
    }}>
      <label>Name<input name="name" defaultValue={user.name} minLength={2} maxLength={60} required/></label>
      <p>{user.email || 'Guest bookings are available in this browser until your session ends. Register to keep them.'}</p>
      <button className="primary">Save changes</button>
      {!user.email && <button type="button" className="outline" onClick={() => openAuth('signup')}>Create account</button>}
    </form>
    <div className="between"><Link to="/bookings">My Bookings →</Link>
      <button className="accent" onClick={() => update(null)}>Sign out</button>
    </div>
  </div>
}

export function Bookings() {
  const { user, openAuth } = useAuth()
  const query = useApi('/bookings', { enabled: Boolean(user) })
  if (!user) return <SignIn/>
  if (!query.data) return <Status query={query}/>
  return <div className="wrap page checkout">
    <h1>My Bookings</h1>
    {!user.email && <p>Guest tickets expire with your session. <button className="accent" onClick={() => openAuth('signup')}>Create an account</button> to keep them.</p>}
    {query.data.length ? query.data.map(b => <Ticket key={b.id} booking={b}/>) : <Status title="No bookings yet"/>}
  </div>
}
