import { useEffect, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import Header from './components/shared/Header'
import Footer from './components/shared/Footer'
import { Status } from './components/shared/UI'
import Auth from './components/Auth'
import { AuthContext } from './context/AuthContext'
import { LocationProvide } from './context/LocationContext'
import { Catalog } from './hooks'
import { useApi } from './apis'
import { Home, Movies, Details } from './pages/Movies'
import { Cinemas, Shows } from './pages/Shows'
import { Seats, Checkout } from './pages/Booking'
import { Profile, Bookings } from './pages/Account'
import './App.css'

export default function App() {
  const catalog = useApi('/catalog', { staleTime: 60000, refetchInterval: 300000 })
  const account = useApi('/me')
  const [modal, setModal] = useState(null)
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const openAuth = (mode, after) => setModal({ mode, after })
  const [saved, setSaved] = useState(() => JSON.parse(localStorage.getItem('watchlist') || '[]'))
  function toggle(id) {
    const next = saved.includes(id) ? saved.filter(key => key !== id) : [...saved, id]
    setSaved(next)
    localStorage.setItem('watchlist', JSON.stringify(next))
  }

  if (!catalog.data) return <Status query={catalog} />
  return <Catalog.Provider value={{ ...catalog.data, saved, toggle }}>
    <LocationProvide cities={catalog.data.cities}>
      <AuthContext.Provider value={{ user: account.data, openAuth }}>
        <div className="flex flex-col min-h-screen">
          <Header />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/movies" element={<Movies />} />
              <Route path="/watchlist" element={<Movies watchlist />} />
              <Route path="/movies/:id" element={<Details />} />
              <Route path="/movies/:id/shows" element={<Shows />} />
              <Route path="/cinemas" element={<Cinemas />} />
              <Route path="/cinemas/:theater" element={<Shows />} />
              <Route path="/seats/:showId" element={<Seats key={pathname} />} />
              <Route path="/checkout/:showId/:key" element={<Checkout key={pathname} />} />
              <Route path="/profile/:id?" element={<Profile />} />
              <Route path="/bookings" element={<Bookings />} />
              <Route path="*" element={<Status />} />
            </Routes>
          </main>
          <Footer />
        </div>
        {modal && <Auth {...modal} close={() => setModal(null)} />}
        <Toaster position="bottom-center" />
      </AuthContext.Provider>
    </LocationProvide>
  </Catalog.Provider>
}
