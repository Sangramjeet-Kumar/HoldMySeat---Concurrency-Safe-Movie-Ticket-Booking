import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { LuClock, LuCheck, LuPrinter } from 'react-icons/lu'
import { request, useApi } from '../apis'
import { useCatalog } from '../hooks'
import { useAuth } from '../context/AuthContext'
import { Status, Artwork } from '../components/shared/UI'
import { timeLabel, formatReleaseDate, calculateTotalPrice, money } from '../utils'
import screen from '../assets/screen.png'

function ShowInfo({ show }) {
  const { movies } = useCatalog()
  const movie = movies.find(m => m.id === show.movieId)
  return <div className="show-info">
    {movie && <Artwork movie={movie}/>}
    <div className="stack compact">
      <h2>{movie?.title || show.movieId}</h2>
      <p>{show.venue.name}, {show.venue.city} · {show.language} · {show.format}</p>
      <strong>{formatReleaseDate(show.date)} · {timeLabel(show)} IST</strong>
    </div>
  </div>
}

export function Seats() {
  const { showId } = useParams()
  const path = '/shows/' + showId
  const query = useApi(path, { refetchInterval: 4000, retry: false })
  const { user, openAuth } = useAuth()
  const navigate = useNavigate()
  const [picked, setPicked] = useState([])
  const [busy, setBusy] = useState(false)
  const map = useRef(null)
  useEffect(() => {
    const el = map.current
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
  }, [query.isSuccess])
  if (!query.data || query.error) return <Status query={query}><Link className="accent" to="/movies">Back to movies</Link></Status>
  const { layout, booked, held, show, currentHold } = query.data
  const selected = picked.filter(id => !booked.includes(id) && !held.includes(id))
  const { total } = calculateTotalPrice(selected, layout)
  function toggle(id) {
    if (selected.includes(id)) setPicked(selected.filter(s => s !== id))
    else if (selected.length >= 10) toast.error('Choose up to 10 seats.')
    else setPicked([...selected, id])
  }
  async function reserve() {
    setBusy(true)
    try {
      const hold = await request(path + '/holds', 'POST', { seats: selected })
      navigate('/checkout/' + showId + '/' + hold.id)
    } catch (err) {
      toast.error(err.message)
      query.refetch()
      if (err.status === 401) openAuth('booking', reserve)
    } finally { setBusy(false) }
  }

  return <div className="wrap page">
    <div className="between wrap-row">
      <ShowInfo show={show}/>
      <Link className="accent" to={'/movies/' + show.movieId + '/shows?date=' + show.date}>Change show</Link>
    </div>
    {currentHold && <Link className="accent" to={'/checkout/' + showId + '/' + currentHold.id}>
      Resume checkout for {currentHold.seats.join(', ')} →
    </Link>}
    <section className="panel hall">
      <div className="legend">{['Available', 'Selected', 'Held', 'Booked'].map(s =>
        <span key={s}><i className={'seat ' + s.toLowerCase()}/>{s}</span>)}</div>
      <p className="pan-hint">Swipe sideways to see all seats</p>
      <div className="seat-scroll" ref={map}>
        <div className="seat-map">
          {layout.map(({ row, type, seats, price }, index) => <div key={row}>
            {layout[index - 1]?.type !== type && <h4>{type} · {money(price)}</h4>}
            <div className="seat-row"><strong>{row}</strong>{seats.map(({ number }) => {
              const id = row + number
              const status = booked.includes(id) ? 'booked' : held.includes(id) ? 'held' : selected.includes(id) ? 'selected' : 'available'
              return <button key={id} className={'seat ' + status + (number === seats.length / 2 + 1 ? ' aisle' : '')}
                disabled={status === 'booked' || status === 'held'} aria-label={id + ' ' + status}
                aria-pressed={status === 'selected'} onClick={() => toggle(id)}>{number}</button>
            })}</div>
          </div>)}
        </div>
      </div>
      <div className="screen"><img src={screen} alt=""/>Screen this way</div>
    </section>
    <div className="between panel proceed">
      <div><h3>{selected.join(', ') || 'Select your seats'}</h3>
        <p>{selected.length !== picked.length ? 'Availability changed. Check your seats.' : 'Up to 10 seats · Includes 5% tax'}</p>
      </div>
      <button className="primary" disabled={!selected.length || busy || picked.length !== selected.length}
        onClick={() => user ? reserve() : openAuth('booking', reserve)}>Continue {total > 0 && ' · ' + money(total)}</button>
    </div>
  </div>
}

export function Ticket({ booking }) {
  return <article className="panel stack ticket">
    <ShowInfo show={booking.show}/>
    <div className="between"><strong>Seats</strong>{booking.seats.join(', ')}</div>
    <div className="between"><span>Booking ID</span><strong>{booking.id.slice(0, 8).toUpperCase()}</strong></div>
    <div className="between"><span>Demo payment</span><strong>{money(booking.total)}</strong></div>
  </article>
}

export function Checkout() {
  const { showId, key } = useParams()
  const path = '/shows/' + showId + '/holds/' + key
  const query = useApi(path, { retry: false })
  const client = useQueryClient()
  const navigate = useNavigate()
  const [now, setNow] = useState(Date.now)
  const [busy, setBusy] = useState(false)
  const hold = query.data
  useEffect(() => {
    if (hold?.confirmed) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [hold?.confirmed])
  const back = '/seats/' + showId
  if (!hold) return <Status query={query}><Link className="accent" to={back}>Return to seats</Link></Status>
  if (hold.confirmed) return <div className="wrap page checkout">
    <h1 className="inline"><LuCheck color="green"/>Booking confirmed</h1>
    <Ticket booking={hold}/>
    <div className="actions"><Link to="/bookings" className="primary">My Bookings</Link>
      <button className="outline" onClick={() => window.print()}><LuPrinter/>Print ticket</button>
    </div>
  </div>

  const left = Math.ceil((hold.expires - now) / 1000)
  if (left <= 0) return <Status title="Your seat hold expired"><Link className="primary" to={back}>Choose seats again</Link></Status>
  async function finish(confirm) {
    setBusy(true)
    try {
      if (confirm) {
        const ticket = await request(path + '/confirm', 'POST')
        client.setQueryData([path], ticket)
        client.invalidateQueries({ queryKey: ['/bookings'] })
      } else {
        await request(path, 'DELETE')
        client.removeQueries({ queryKey: ['/shows/' + showId] })
        navigate(back, { replace: true })
      }
    } catch (error) {
      toast.error(error.message)
      query.refetch()
    } finally { setBusy(false) }
  }
  return <div className="wrap page checkout">
    <div className="between"><h1>Checkout</h1>
      <span className="inline accent"><LuClock/>Held for {Math.floor(left/60)}:{String(left%60).padStart(2,'0')}</span>
    </div>
    <div className="panel stack ticket">
      <ShowInfo show={hold.show}/>
      <div className="between"><strong>Seats {hold.seats.join(', ')}</strong>
        <button className="accent" disabled={busy} onClick={() => finish(false)}>Change seats</button>
      </div>
      <div className="between"><span>Tickets × {hold.seats.length}</span>{money(hold.base)}</div>
      <div className="between"><span>Tax (5%)</span>{money(hold.tax)}</div>
      <h3 className="between">Total<span>{money(hold.total)}</span></h3>
    </div>
    <p>Demo payment only. No money will be charged and no real cinema tickets will be issued.</p>
    <button className="primary" disabled={busy} onClick={() => finish(true)}>Confirm booking · {money(hold.total)}</button>
  </div>
}
