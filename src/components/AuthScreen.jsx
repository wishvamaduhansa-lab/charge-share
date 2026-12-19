import { useState } from 'react'

export default function AuthScreen({ onLogin, onSignup }) {
  const [mode, setMode] = useState('login')
  const [f, setF] = useState({ name: '', email: '', pass: '' })
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setErr('') }

  const submit = async (e) => {
    e.preventDefault()
    const email = f.email.trim()
    if (!email || !f.pass) return setErr('Enter your email and password.')
    if (mode === 'signup') {
      if (!f.name.trim()) return setErr('Please enter your name.')
      if (f.pass.length < 6) return setErr('Password must be at least 6 characters.')
    }
    setBusy(true)
    const res = mode === 'signup' ? await onSignup(f.name.trim(), email, f.pass) : await onLogin(email, f.pass)
    setBusy(false)
    if (res && res.error) setErr(res.error)
    if (res && res.info) { setInfo(res.info); setMode('login') }
  }

  return (
    <form className="auth" onSubmit={submit}>
      <div className="logo small"><svg width="30" height="30" viewBox="0 0 24 24" fill="#fff"><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg></div>
      <h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
      <div className="muted">Find and share EV chargers in Sri Lanka</div>
      {mode === 'signup' && <><label className="lab" htmlFor="an">Name</label><input id="an" className="inp" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Your name" /></>}
      <label className="lab" htmlFor="ae">Email</label>
      <input id="ae" className="inp" type="email" autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com" />
      <label className="lab" htmlFor="aw">Password</label>
      <input id="aw" className="inp" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.pass} onChange={(e) => set('pass', e.target.value)} placeholder="At least 6 characters" />
      {err && <div className="err" role="alert">{err}</div>}
      {info && <div className="notice">{info}</div>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Sign up'}</button>
      <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErr(''); setInfo('') }}>
        {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
      </button>
    </form>
  )
}
