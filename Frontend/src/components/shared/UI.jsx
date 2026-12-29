import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { LuX, LuChevronRight, LuFilm } from 'react-icons/lu'

export function Dialog({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog ref={ref} aria-label={title} onCancel={onClose}
    onClick={e => { if (e.target === ref.current) onClose() }}>
    <div className="dialog-body">
      <div className="between"><h2>{title}</h2><button aria-label="Close" onClick={onClose}><LuX /></button></div>
      {children}
    </div>
  </dialog>
}

export function Status({ query, title = 'Page not found', children }) {
  if (query?.isPending) return <div className="empty" role="status">Loading…</div>
  return <section className="empty">
    <LuFilm /><h2>{query?.error?.message || title}</h2>
    {children || (query ? <button className="primary" onClick={() => query.refetch()}>Try again</button>
      : <Link className="primary" to="/movies">Browse movies</Link>)}
  </section>
}

export function Section({ title, to, children, action = 'See All' }) {
  return <section className="section">
    <div className="between section-top">
      <h2>{title}</h2>
      {to && <Link className="accent inline" to={to}>{action} <LuChevronRight size={17}/></Link>}
    </div>
    {children}
  </section>
}

// Cached artwork uses the CDN filename so a new catalogue entry can fall back to its URL.
export function Artwork({ movie, wide, ...props }) {
  const url = wide ? movie.backdropUrl : movie.posterUrl
  return <img key={url} src={'/films/' + (wide ? 'wide-' : '') + url.split('/').pop()} alt=""
    onError={e => {
      const img = e.currentTarget
      if (img.src !== url) img.src = url
      else img.style.visibility = 'hidden'
    }} {...props} />
}
