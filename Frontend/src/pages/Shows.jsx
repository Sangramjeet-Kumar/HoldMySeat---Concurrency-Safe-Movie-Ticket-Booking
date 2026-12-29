import { Link, useParams, useSearchParams } from 'react-router-dom'
import { LuChevronRight } from 'react-icons/lu'
import { addDays, format, parseISO } from 'date-fns'
import { useCity } from '../context/LocationContext'
import { useCatalog, useMovie } from '../hooks'
import { useApi } from '../apis'
import { timeLabel } from '../utils'
import { Artwork, Status } from '../components/shared/UI'
import PVR from '../assets/pvr.avif'
import INOX from '../assets/inox.avif'
import Cinepolis from '../assets/cinepolis.avif'

const logos = { PVR, INOX, Cinepolis }

export function VenueList() {
  const { city } = useCity()
  const venues = useApi('/theaters?city=' + city)
  if (!venues.data) return <Status query={venues}/>
  return <div className="venues">{venues.data.map(v => <Link to={'/cinemas/' + v.id} key={v.id}>
    <img src={logos[v.brand]} alt=""/><div><h3>{v.name}</h3><p>{city}</p></div><LuChevronRight/>
  </Link>)}</div>
}

export function Cinemas() {
  const { city } = useCity()
  return <div className="wrap page"><h1>Cinemas in {city}</h1><VenueList/></div>
}

export function Shows() {
  const movie = useMovie()
  const { theater } = useParams()
  const { movies, today } = useCatalog()
  const { city } = useCity()
  const [params, setParams] = useSearchParams()
  const dates = Array.from({ length: 7 }, (_, i) => format(addDays(parseISO(today), i), 'yyyy-MM-dd'))
  const first = dates.find(date => date >= (movie?.releaseDate || today) &&
    Date.parse(date + 'T23:00:00+05:30') > Date.now())
  const date = params.get('date') || first || today
  const venues = useApi('/theaters?city=' + city)
  const venue = venues.data?.find(v => v.id === theater)
  const query = new URLSearchParams({ city, date, ...(theater ? { theater } : { movie: movie?.id }) })
  const shows = useApi('/shows?' + query, { refetchInterval: 60000 })
  const filters = ['language', 'format']
  function change(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  if (!venues.data) return <Status query={venues}/>
  if (!movie && !venue) return <Status/>
  const filtered = shows.data?.filter(show => filters.every(k => !params.get(k) || params.get(k) === show[k])) || []
  const groups = (venue ? movies : venues.data).map(item => ({
    ...item, slots: filtered.filter(s => (venue ? s.movieId : s.venue.id) === item.id),
  })).filter(g => g.slots.length)

  return <div className="wrap page">
    <div className="stack compact">
      <h1>{movie?.title || venue.name}</h1>
      <p>{city} · Demo showtimes · All times in IST</p>
    </div>
    <div className="show-controls between">
      <div className="dates">{dates.map(d => <button key={d} aria-pressed={date === d}
        disabled={movie && d < movie.releaseDate} onClick={() => change('date', d)}>
        {format(parseISO(d), 'EEE')}<strong>{d.slice(-2)}</strong>{format(parseISO(d), 'MMM')}
      </button>)}</div>
      <div className="filters">{filters.map(k => <select key={k} aria-label={k} value={params.get(k) || ''}
        onChange={e => change(k, e.target.value)}>
        <option value="">{k === 'language' ? 'All Languages' : 'All Formats'}</option>
        {[...new Set((movie ? [movie] : movies).flatMap(m => k === 'language' ? m.languages : m.format))]
          .map(v => <option key={v}>{v}</option>)}
      </select>)}</div>
    </div>
    {!shows.data ? <Status query={shows}/> : !groups.length ?
      <Status title="No screenings for this selection">
        <button className="accent" onClick={() => setParams({})}>Reset date and filters</button>
      </Status> :
      <div className="show-list">{groups.map(group => <section key={group.id}>
        <Link className="inline" to={venue ? '/movies/' + group.id : '/cinemas/' + group.id}>
          {venue ? <Artwork movie={group}/> : <img src={logos[group.brand]} alt=""/>}
          <h3>{group.title || group.name}</h3>
        </Link>
        <div className="slots">{group.slots.map(s => <Link key={s.id} to={'/seats/' + s.id}>
          {timeLabel(s)}<small>{s.language} · {s.format}</small>
        </Link>)}</div>
      </section>)}</div>}
  </div>
}
