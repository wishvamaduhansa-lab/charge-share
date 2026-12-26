import { useState } from 'react'
import { useBackClose } from '../lib/back.js'

// Asks the driver for the car's battery level (shown when charging starts and when it stops).
export default function BatterySheet({ title, text, initial = '', min = 0, confirm, onSubmit, onClose, busy }) {
  useBackClose(!!onClose, onClose)
  const [v, setV] = useState(initial === '' ? '' : String(initial))
  const [err, setErr] = useState('')
  const n = Number(v)
  const set = (x) => { setV(x); setErr('') }
  const submit = (e) => {
    e.preventDefault()
    if (v === '' || !Number.isInteger(n) || n < min || n > 100) return setErr(`Enter a whole number from ${min} to 100.`)
    onSubmit(n)
  }
  return (
    <div className="sheetbg" onClick={onClose}>
      <form className="sheet" noValidate onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="title">{title}</div>
        <div className="muted">{text}</div>
        <label className="lab" htmlFor="bp">Battery level (%)</label>
        <div className="battrow">
          <input id="bp" className="inp" type="number" inputMode="numeric" min={min} max="100" value={v} onChange={(e) => set(e.target.value)} placeholder="e.g. 35" autoFocus />
          <span className="pctsign">%</span>
        </div>
        <input className="range" type="range" min={min} max="100" value={v !== '' && Number.isFinite(n) ? Math.min(100, Math.max(min, n)) : min} onChange={(e) => set(e.target.value)} aria-label="Battery level" />
        {err && <div className="err" role="alert">{err}</div>}
        <button className="btn" type="submit" disabled={busy}>{confirm}</button>
        {onClose && <button type="button" className="link" onClick={onClose}>Cancel</button>}
      </form>
    </div>
  )
}
