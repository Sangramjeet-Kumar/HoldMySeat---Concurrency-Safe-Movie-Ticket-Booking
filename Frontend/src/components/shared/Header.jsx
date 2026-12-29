import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import mainLogo from "../../assets/main-icon.png"
import { LuSearch, LuChevronDown, LuMapPin, LuCheck, LuHeart, LuTicket, LuMenu, LuUserRound, LuArrowUpRight } from 'react-icons/lu'
import { useCatalog } from '../../hooks'
import { useCity } from '../../context/LocationContext'
import { useAuth } from '../../context/AuthContext'
import { Artwork, Dialog } from './UI'

function Search() {
  const [term, setTerm] = useState('')
  const [active, setActive] = useState(false)
  const { movies } = useCatalog()
  const navigate = useNavigate()
  const results = movies.filter(m => m.title.toLowerCase().includes(term.trim().toLowerCase()))
  function reset() {
    setTerm('')
    setActive(false)
  }
  return <form className="search-box" role="search" onSubmit={e => {
    e.preventDefault()
    if (term.trim()) navigate('/movies?q=' + encodeURIComponent(term.trim()))
    reset()
    e.currentTarget.querySelector('input').blur()
  }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setActive(false) }}>
    <LuSearch size={19}/>
    <input type="search" placeholder="Search for movies" aria-label="Search for movies"
      value={term} onFocus={() => setActive(true)} onKeyDown={e => { if (e.key === 'Escape') reset() }}
      onChange={e => { setTerm(e.target.value); setActive(true) }}/>
    {active && term.trim() && <div className="suggestions">
      {results.length === 0 && <p>No matching movies</p>}
      {results.slice(0, 5).map(movie => <Link key={movie.id} to={'/movies/' + movie.id} onClick={reset}>
        <Artwork movie={movie} />{movie.title}
      </Link>)}
    </div>}
  </form>
}

const more = {
  Stream: '/explore/c/stream?cat=Online+Streaming+Events', Events: '/explore/events', Plays: '/explore/plays',
  Sports: '/explore/sports?cat=SP', Activities: '/explore/activities', ListYourShow: '/list-your-show/',
  Corporates: '/voucher', Offers: '/offers', 'Gift Cards': '/giftcards',
}

const Header = () => {
  const { city, cities, selectCity } = useCity()
  const { user, openAuth } = useAuth()
  const [dialog, setDialog] = useState('')
  const [filter, setFilter] = useState('')
  const navigate = useNavigate()
  const { pathname } = useLocation()
  function close() { setDialog(''); setFilter('') }

  return (
    <header className="w-full text-sm bg-white">
      {/* Top navbar */}
      <div className="wrap top-nav flex justify-between items-center">
        <Link to="/" className="brand"><img src={mainLogo} alt="HoldMySeat Logo" /></Link>
        <Search />
        <div className="flex items-center account-nav">
          <button className="inline city" onClick={() => setDialog('city')}>
            <LuMapPin size={18}/>{city}<LuChevronDown size={15}/>
          </button>
          {user ? <Link className="inline" to="/profile" aria-label="My profile"><LuUserRound size={18}/><span className="username">{user.name}</span></Link>
            : <>
              <button className="signin" onClick={() => openAuth('login')}>Sign In</button>
              <button className="primary signup" onClick={() => openAuth('signup')}>Sign Up</button>
            </>}
          <button aria-label="Open menu" onClick={() => setDialog('menu')}><LuMenu size={23}/></button>
        </div>
      </div>

      {/* Bottom navbar */}
      <div className="sub-nav">
        <div className="wrap between">
          <nav>
            <NavLink to="/">Home</NavLink>
            <NavLink to="/movies">Movies</NavLink>
            <NavLink to="/cinemas">Cinemas</NavLink>
            <button className="inline more" onClick={() => setDialog('explore')}>Explore <LuChevronDown size={14}/></button>
          </nav>
          <nav>
            <NavLink to="/watchlist" aria-label="Watchlist"><LuHeart size={17}/><span>Watchlist</span></NavLink>
            <NavLink to="/bookings" aria-label="My bookings"><LuTicket size={18}/><span>My Bookings</span></NavLink>
          </nav>
        </div>
      </div>
      {dialog === 'city' && <Dialog title="Choose your city" onClose={close}>
        <input type="search" aria-label="Find city" placeholder="Search for a city" value={filter} onChange={e => setFilter(e.target.value)}/>
        <div className="city-list">{cities.filter(c => c.toLowerCase().includes(filter.trim().toLowerCase())).map(c =>
          <button key={c} className={city === c ? 'accent' : ''} onClick={() => {
            selectCity(c)
            if (c !== city && /^\/(cinemas\/|seats|checkout)/.test(pathname)) navigate('/cinemas')
            close()
          }}>{c}{c === city && <LuCheck/>}</button>)}</div>
      </Dialog>}
      {dialog === 'menu' && <Dialog title={user ? 'Hi, ' + user.name : 'My account'} onClose={close}>
        <div className="stack" onClick={close}>
          {user ? <Link to="/profile">My profile</Link> : <button className="primary" onClick={() => openAuth('login')}>Sign In</button>}
          <Link to="/bookings">My bookings</Link><Link to="/watchlist">Watchlist</Link>
          <Link to="/movies">Movies</Link><Link to="/cinemas">Cinemas</Link>
        </div>
      </Dialog>}
      {dialog === 'explore' && <Dialog title="Explore on BookMyShow" onClose={close}>
        <div className="city-list">{Object.entries(more).map(([title, slug]) =>
          <a key={title} href={'https://in.bookmyshow.com' + slug} target="_blank" rel="noreferrer">{title}<LuArrowUpRight /></a>)}</div>
      </Dialog>}
    </header>
  )
}

export default Header
