import { useState } from 'react'
import NotifySettings from './NotifySettings.jsx'

const CONNECTORS = ['Type 2', 'CCS2', 'CHAdeMO']

export default function ProfileView({ user, stats, onSave, onLogout, onMessage }) {
  const [f, setF] = useState({ name: user.name, model: user.car.model, connector: user.car.connector, batteryKwh: String(user.car.batteryKwh) })
  const [saved, setSaved] = useState(false)
  const [err, setErr] = useState('')
  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setSaved(false) }
  const save = async (e) => {
    e.preventDefault()
    const e2 = await onSave({ ...user, name: f.name.trim() || user.name, car: { model: f.model.trim(), connector: f.connector, batteryKwh: Number(f.batteryKwh) > 0 ? Number(f.batteryKwh) : 40 } })
    setErr(e2 || '')
    setSaved(!e2)
  }
  return (
    <div className="view">
      <form className="body" onSubmit={save}>
        <div className="avatar">{(user.name || '?').slice(0, 1).toUpperCase()}</div>
        <h1 className="center">{user.name}</h1>
        <div className="muted center">{user.email}</div>
        <div className="stats">
          <div><b>{stats.bookings}</b><small>Bookings</small></div>
          <div><b>{stats.chargers}</b><small>My chargers</small></div>
          <div><b>{stats.reviews}</b><small>Reviews</small></div>
        </div>
        <h2>Notifications</h2>
        <NotifySettings onMessage={onMessage} />
        <h2>About you</h2>
        <label className="lab" htmlFor="pn">Name</label><input id="pn" className="inp" value={f.name} onChange={(e) => set('name', e.target.value)} />
        <h2>My car</h2>
        <label className="lab" htmlFor="pm">Model</label><input id="pm" className="inp" value={f.model} onChange={(e) => set('model', e.target.value)} placeholder="e.g. Nissan Leaf" />
        <div className="lab">Connector type</div>
        <div className="tags">{CONNECTORS.map((t) => <button type="button" key={t} className={'chip' + (f.connector === t ? ' on' : '')} onClick={() => set('connector', t)}>{t}</button>)}</div>
        <label className="lab" htmlFor="pb">Battery size (kWh)</label><input id="pb" type="number" className="inp" value={f.batteryKwh} onChange={(e) => set('batteryKwh', e.target.value)} />
        {err && <div className="err">{err}</div>}
        <button className="btn" type="submit">{saved ? 'Saved' : 'Save profile'}</button>
        <button type="button" className="ghost full" onClick={onLogout}>Log out</button>
      </form>
    </div>
  )
}
