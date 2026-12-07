import { useState } from 'react'
import { areas } from '../data/areas.js'

const CONNECTORS = ['Type 2', 'CCS2', 'CHAdeMO']
const t12 = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }

export default function AddCharger({ onSave, onCancel }) {
  const [f, setF] = useState({ name: '', area: areas[0].name, connectors: ['Type 2'], powerKw: '7.4', price: '95', from: '08:00', to: '18:00', rules: '', access: '' })
  const [err, setErr] = useState('')
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const toggle = (t) => set('connectors', f.connectors.includes(t) ? f.connectors.filter((x) => x !== t) : [...f.connectors, t])

  const submit = (e) => {
    e.preventDefault()
    if (!f.name.trim()) return setErr('Please give your charger a name.')
    if (!f.connectors.length) return setErr('Choose at least one connector type.')
    if (!(Number(f.powerKw) > 0) || !(Number(f.price) > 0)) return setErr('Power and price must be more than 0.')
    const a = areas.find((x) => x.name === f.area)
    const jitter = () => (Math.random() - 0.5) * 0.006
    onSave({
      id: Date.now(), mine: true, kind: 'home', name: f.name.trim(), host: 'You', area: a.name,
      lat: a.lat + jitter(), lng: a.lng + jitter(), connectors: f.connectors,
      powerKw: Number(f.powerKw), price: Math.round(Number(f.price)), rating: null, reviews: 0,
      hours: `${t12(f.from)} - ${t12(f.to)}`,
      rules: f.rules.split('\n').map((s) => s.trim()).filter(Boolean),
      access: f.access.trim(),
    })
  }

  return (
    <form className="detail" onSubmit={submit}>
      <button type="button" className="back" onClick={onCancel}>&larr; Cancel</button>
      <div className="body">
        <h1>Add my charger</h1>
        <div className="muted">Only the area is shown to drivers until you accept a booking.</div>

        <label className="lab" htmlFor="n">Charger name</label>
        <input id="n" className="inp" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Nimal's Driveway" />

        <label className="lab" htmlFor="a">Area</label>
        <select id="a" className="inp" value={f.area} onChange={(e) => set('area', e.target.value)}>
          {areas.map((a) => <option key={a.name}>{a.name}</option>)}
        </select>

        <div className="lab">Connector types</div>
        <div className="tags">
          {CONNECTORS.map((t) => (
            <button type="button" key={t} className={'chip' + (f.connectors.includes(t) ? ' on' : '')} onClick={() => toggle(t)}>{t}</button>
          ))}
        </div>

        <div className="two">
          <div><label className="lab" htmlFor="p">Power (kW)</label><input id="p" type="number" step="0.1" className="inp" value={f.powerKw} onChange={(e) => set('powerKw', e.target.value)} /></div>
          <div><label className="lab" htmlFor="r">Price (Rs per kWh)</label><input id="r" type="number" className="inp" value={f.price} onChange={(e) => set('price', e.target.value)} /></div>
          <div><label className="lab" htmlFor="f">Available from</label><input id="f" type="time" className="inp" value={f.from} onChange={(e) => set('from', e.target.value)} /></div>
          <div><label className="lab" htmlFor="t">Available until</label><input id="t" type="time" className="inp" value={f.to} onChange={(e) => set('to', e.target.value)} /></div>
        </div>

        <label className="lab" htmlFor="h">House rules (one per line)</label>
        <textarea id="h" className="inp" rows="3" value={f.rules} onChange={(e) => set('rules', e.target.value)} placeholder={'Park in the marked bay\nQuiet after 9 PM'} />

        <label className="lab" htmlFor="x">Private access notes (shown after you accept)</label>
        <textarea id="x" className="inp" rows="2" value={f.access} onChange={(e) => set('access', e.target.value)} placeholder="Gate code, ask the guard, park on the left" />

        {err && <div className="err">{err}</div>}
      </div>
      <div className="bar"><button className="btn" type="submit">Save my charger</button></div>
    </form>
  )
}
