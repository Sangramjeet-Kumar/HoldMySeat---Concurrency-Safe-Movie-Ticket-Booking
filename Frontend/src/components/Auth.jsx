import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { request } from '../apis'
import { Dialog } from './shared/UI'
import { useAuth } from '../context/AuthContext'

export default function Auth({ mode, after, close }) {
  const [signup, setSignup] = useState(mode === 'signup')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const client = useQueryClient()
  const { user } = useAuth()

  async function submit(path, data) {
    setBusy(true)
    try {
      const account = await request(path, 'POST', data)
      client.setQueryData(['/me'], account)
      client.removeQueries({ queryKey: ['/bookings'] })
      close()
      after?.()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return <Dialog title={signup ? 'Create account' : 'Sign in'} onClose={close}>
    {user && !user.email && <p>{signup ? 'Keep your guest bookings with this account.' : 'Signing in switches away from your guest bookings.'}</p>}
    <form className="stack" onSubmit={e => {
      e.preventDefault()
      submit(signup ? '/signup' : '/login', Object.fromEntries(new FormData(e.currentTarget)))
    }}>
      {signup && <label>Full name<input name="name" autoComplete="name" minLength={2} maxLength={60} required /></label>}
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Password<input name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'}
        minLength={8} maxLength={128} placeholder="At least 8 characters" required /></label>
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>{signup ? 'Sign Up' : 'Sign In'}</button>
      {mode === 'booking' && <button type="button" className="outline" disabled={busy}
        onClick={() => submit('/guest')}>Continue as guest</button>}
    </form>
    <p className="text-center">{signup ? 'Already registered? ' : 'New here? '}
      <button className="accent" onClick={() => { setSignup(!signup); setError('') }}>
        {signup ? 'Sign In' : 'Sign Up'}
      </button>
    </p>
  </Dialog>
}
