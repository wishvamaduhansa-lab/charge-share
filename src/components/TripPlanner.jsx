import { useState } from 'react'
import { useBackClose } from '../lib/back.js'
import { searchPlaces, getMyLocation, getRoute } from '../lib/geo.js'

export default function TripPlanner({ onRoute, onClose, onClear }) {
  useBackClose(true, onClose)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [choices, setChoices] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async (dest) => {
    setBusy(true); setErr('')
    try {
      let origin
      if (from.trim()) {
        const f = await searchPlaces(from.trim())
        if (!f.length) throw new Error('Could not find the starting place. Try a town or district name.')
        origin = f[0]
      } else origin = await getMyLocation()
      const r = await getRoute(origin, dest)
      onRoute({ fromName: origin.name.split(',')[0], toName: dest.name.split(',')[0], ...r })
    } catch (e) { setErr(e.message) }
    setBusy(false)
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!to.trim()) return setErr('Type where you are going.')
    setBusy(true); setErr(''); setChoices(null)
    try {
      const found = await searchPlaces(to.trim())
      if (!found.length) throw new Error('Could not find that place in Sri Lanka. Try a town or district name.')
      if (found.length === 1) return run(found[0])
      setChoices(found)
    } catch (e2) { setErr(e2.message) }
    setBusy(false)
  }

  return (
    <div className="sheetbg" onClick={onClose}>
      <form className="sheet" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="title">Plan a trip</div>
        <div className="muted">See the chargers along your route.</div>
        <label className="lab" htmlFor="tf">From</label>
        <input id="tf" className="inp" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="My location" />
        <label className="lab" htmlFor="tt">Where to?</label>
        <input id="tt" className="inp" value={to} onChange={(e) => { setTo(e.target.value); setChoices(null) }} placeholder="e.g. Kandy" autoFocus />
        {choices && (
          <div className="choices" role="list">
            <div className="muted">Which one do you mean?</div>
            {choices.map((c) => <button type="button" role="listitem" key={c.name + c.lat} className="choice" onClick={() => run(c)}>{c.name}</button>)}
          </div>
        )}
        {err && <div className="err" role="alert">{err}</div>}
        {!choices && <button className="btn" type="submit" disabled={busy}>{busy ? 'Finding your route...' : 'Find chargers on my route'}</button>}
        {onClear && <button type="button" className="link" onClick={onClear}>Clear current route</button>}
      </form>
    </div>
  )
}
