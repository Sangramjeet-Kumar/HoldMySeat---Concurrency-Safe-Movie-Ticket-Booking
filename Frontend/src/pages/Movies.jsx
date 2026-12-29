import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { LuChevronLeft, LuChevronRight, LuTicket, LuHeart, LuPlay, LuCheck } from 'react-icons/lu'
import { FaStar, FaThumbsUp } from 'react-icons/fa'
import { useCatalog, useMovie } from '../hooks'
import { useCity } from '../context/LocationContext'
import { Artwork, Section, Status } from '../components/shared/UI'
import { formatReleaseDate } from '../utils'
import { VenueList } from './Shows'

const trailers = {
  ramayana: 'llLHwxkZ02k', king: 'ICA0FzFn1eE', eetha: 'nCa4BGy3MJ8', 'dune-part-three': 'NdvqHc56lE0',
}

function MovieActions({ movie }) {
  return <div className="actions">
    <Link className="primary" to={'/movies/' + movie.id + '/shows'}><LuTicket size={19}/>Book Tickets</Link>
    {trailers[movie.id] && <a className="ghost" target="_blank" rel="noreferrer"
      href={'https://www.youtube.com/watch?v=' + trailers[movie.id]}><LuPlay size={16} fill="currentColor"/>Watch Trailer</a>}
  </div>
}

function Rating({ movie, votes }) {
  return movie.rating ? <span className="rating"><FaStar />{movie.rating}/10 {votes && <small>{movie.votes} Votes</small>}</span>
    : <span className="rating"><FaThumbsUp />{movie.votes} interested</span>
}

function Hero() {
  const { movies } = useCatalog()
  const [slide, setSlide] = useState(0)
  const picks = Object.keys(trailers).map(id => movies.find(m => m.id === id)).filter(Boolean)
  const movie = picks[slide]
  const start = useRef()
  const step = n => setSlide(i => (i + n + picks.length) % picks.length)
  if (!movie) return null
  return <section className={'hero ' + movie.id} aria-label="Featured movies"
    onTouchStart={e => { start.current = e.touches[0].clientX }}
    onTouchEnd={e => {
      const dx = e.changedTouches[0].clientX - start.current
      if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1)
    }}>
    <Artwork wide movie={movie} className="hero-art" fetchPriority="high" />
    <div className="hero-copy" key={movie.id}>
      <div className="kicker"><i/> Now Showing</div>
      <h1><Link to={'/movies/' + movie.id}>{movie.title}</Link></h1>
      <div className="metadata"><Rating movie={movie}/><b>•</b>{movie.genre.slice(0,3).join(', ')}<b>•</b>{movie.duration}</div>
      <MovieActions movie={movie}/>
    </div>
    <div className="dots">{picks.map((m, i) => <button key={m.id} aria-label={'Show ' + m.title}
      aria-pressed={i === slide} onClick={() => setSlide(i)}/>)}</div>
    <div className="arrows">
      <button aria-label="Previous feature" onClick={() => step(-1)}><LuChevronLeft/></button>
      <button aria-label="Next feature" onClick={() => step(1)}><LuChevronRight/></button>
    </div>
  </section>
}

function MovieCard({ movie }) {
  return <Link className="movie-card" to={'/movies/' + movie.id}>
    <div className="poster">
      <Artwork movie={movie} loading="lazy" />
      <Rating movie={movie} votes/>
    </div>
    <h3>{movie.title}</h3>
    <p>{movie.genre.join(' / ')}</p>
  </Link>
}

function MovieGrid({ movies }) {
  return <div className="movie-grid">{movies.map(m => <MovieCard key={m.id} movie={m}/>)}</div>
}

function Recommendations({ movies }) {
  const row = useRef()
  const [end, setEnd] = useState(false)
  return <Section title="Recommended Movies" to="/movies">
    <div className="rail">
      <div ref={row} className="scrollbar-hide" onScroll={({ currentTarget: el }) =>
        setEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 5)}>
        <MovieGrid movies={movies}/>
      </div>
      <button className="round" aria-label={end ? 'Previous movies' : 'More movies'} onClick={() =>
        row.current.scrollBy({ left: row.current.clientWidth * (end ? -1 : 1), behavior: 'smooth' })}>
        {end ? <LuChevronLeft/> : <LuChevronRight/>}
      </button>
    </div>
  </Section>
}

export function Home() {
  const { movies } = useCatalog()
  const { city } = useCity()
  return <div className="wrap home">
    <Hero/>
    <Recommendations movies={movies}/>
    <Section title={'Cinemas in ' + city} to="/cinemas" action="Browse Cinemas"><VenueList/></Section>
  </div>
}

export function Movies({ watchlist }) {
  const { movies, saved } = useCatalog()
  const { city } = useCity()
  const [params, setParams] = useSearchParams()
  const q = params.get('q')
  const filters = { languages: 'Languages', genre: 'Genres', format: 'Formats' }
  const results = movies.filter(m => (!watchlist || saved.includes(m.id)) &&
    (!q || m.title.toLowerCase().includes(q.toLowerCase())) &&
    Object.keys(filters).every(k => !params.get(k) || m[k].includes(params.get(k))))
  function choose(key, value) {
    const next = new URLSearchParams(params)
    if (value && params.get(key) !== value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  return <div className="wrap page">
    <h1>{watchlist ? 'My Watchlist' : q ? 'Results for “' + q + '”' : 'Movies in ' + city}</h1>
    {!watchlist && <div className="filters">
      {Object.entries(filters).map(([key, title]) => <select key={key} value={params.get(key) || ''}
        aria-label={title} onChange={e => choose(key, e.target.value)}>
        <option value="">All {title}</option>
        {[...new Set(movies.flatMap(m => m[key]))].map(v => <option key={v}>{v}</option>)}
      </select>)}
      {params.size > 0 && <button className="accent" onClick={() => setParams({})}>Clear all</button>}
    </div>}
    {watchlist && <p>Movies saved on this device</p>}
    {results.length ? <MovieGrid movies={results}/> : <Status title={watchlist ? 'Save movies from their details page' : 'No matching movies'} />}
  </div>
}

export function Details() {
  const movie = useMovie()
  const { saved, toggle, movies } = useCatalog()
  if (!movie) return <Status/>
  const added = saved.includes(movie.id)
  return <div className="wrap home">
    <section className="detail">
      <Artwork wide movie={movie} className="backdrop"/>
      <Artwork movie={movie} className="cover"/>
      <div className="stack">
        <h1>{movie.title}</h1>
        <Rating movie={movie} votes/>
        <p>{movie.format.join(', ')} &nbsp; • &nbsp; {movie.languages.join(', ')}</p>
        <p>{[movie.duration, movie.genre.join(', '), movie.certification, formatReleaseDate(movie.releaseDate)].join('  •  ')}</p>
        <MovieActions movie={movie}/>
      </div>
    </section>
    <section className="section">
      <div className="between"><h2>About the movie</h2>
        <button className="outline" onClick={() => toggle(movie.id)} aria-pressed={added}>
          {added ? <LuCheck/> : <LuHeart/>}{added ? 'Saved' : 'Watchlist'}
        </button>
      </div>
      <p className="summary">{movie.description}</p>
    </section>
    <Section title="You might also like" to="/movies">
      <MovieGrid movies={movies.filter(m => m.id !== movie.id).slice(0, 5)}/>
    </Section>
  </div>
}
