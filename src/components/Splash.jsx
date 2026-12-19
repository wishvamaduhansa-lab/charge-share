import { useEffect, useState } from 'react'

// Loading screen shown for a moment when the app opens.
export default function Splash() {
  const [phase, setPhase] = useState('show')
  useEffect(() => {
    const a = setTimeout(() => setPhase('fade'), 1600)
    const b = setTimeout(() => setPhase('gone'), 2100)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [])
  if (phase === 'gone') return null
  return (
    <div className={'splash ' + phase} role="status" aria-label="Loading">
      <div className="logo">
        <svg width="44" height="44" viewBox="0 0 24 24" fill="#0F7B5F"><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg>
      </div>
      <div className="brand">ChargeShare LK</div>
      <div className="tagline">Find and share EV chargers in Sri Lanka</div>
      <div className="spin" />
    </div>
  )
}
