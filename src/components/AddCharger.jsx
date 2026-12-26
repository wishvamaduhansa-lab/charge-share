import { useState } from 'react'
import { districts } from '../data/districts.js'
import { compress } from '../lib/image.js'
import { useBackClose } from '../lib/back.js'

const CONNECTORS = ['Type 2', 'CCS2', 'CHAdeMO']
const MAX_PHOTOS = 3

export default function AddCharger({ onSave, onCancel }) {
  useBackClose(true, onCancel)
  const [f, setF] = useState({ name: '', district: 'Colombo', town: '', connectors: ['Type 2'], powerKw: '7.4', price: '95', from: '08:00', to: '18:00', rules: '', exact: '', access: '' })
  const [photos, setPhotos] = useState([])
  const [gps, setGps] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }))
  const toggle = (t) => set('connectors', f.connectors.includes(t) ? f.connectors.filter((x) => x !== t) : [...f.connectors, t])

  const addPhotos = async (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    const room = MAX_PHOTOS - photos.length
    setErr(files.length > room ? `You can add up to ${MAX_PHOTOS} photos.` : '')
    const next = []
    for (const file of files.slice(0, room)) {
      try { const blob = await compress(file); next.push({ id: Math.random(), blob, url: URL.createObjectURL(blob) }) } catch { setErr('Could not read one of the photos. Please use a JPG or PNG.') }
    }
    setPhotos((p) => [...p, ...next])
  }
  const useMyLocation = () => {
    if (!navigator.geolocation) return setErr('Location is not available on this device.')
    navigator.geolocation.getCurrentPosition(
      (p) => { setGps({ lat: p.coords.latitude, lng: p.coords.longitude }); setErr('') },
      () => setErr('Could not get your location. Allow location access, or skip this and the district centre is used.'),
    )
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!f.name.trim()) return setErr('Please give your charger a name.')
    if (!f.town.trim()) return setErr('Please enter your town.')
    if (!f.connectors.length) return setErr('Choose at least one connector type.')
    if (!(Number(f.powerKw) > 0) || !(Number(f.price) > 0)) return setErr('Power and price must be more than 0.')
    if (f.from >= f.to) return setErr('The closing time must be later than the opening time.')
    const d = districts.find((x) => x.name === f.district)
    const base = gps || d
    const spread = gps ? 0.003 : 0.012 // the pin never shows the exact home
    const jitter = () => (Math.random() - 0.5) * spread
    setBusy(true)
    await onSave({
      name: f.name.trim(), district: d.name, area: f.town.trim(), lat: base.lat + jitter(), lng: base.lng + jitter(),
      connectors: f.connectors, powerKw: Number(f.powerKw), price: Math.round(Number(f.price)), from: f.from, to: f.to,
      rules: f.rules.split('\n').map((s) => s.trim()).filter(Boolean), exact: f.exact.trim(), access: f.access.trim(),
      photos: photos.map((p) => p.blob),
    })
    setBusy(false)
  }

  return (
    <form className="detail" onSubmit={submit}>
      <button type="button" className="back" onClick={onCancel}>&larr; Cancel</button>
      <div className="body">
        <h1>Add my charger</h1>
        <div className="muted">Only the town and district are shown to drivers until you accept a booking.</div>

        <label className="lab" htmlFor="n">Charger name</label>
        <input id="n" className="inp" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Nimal's Driveway" />

        <div className="lab">Photos of the charging place (up to {MAX_PHOTOS})</div>
        <div className="photogrid">
          {photos.map((p) => (
            <div className="ph" key={p.id}><img src={p.url} alt="Selected photo" /><button type="button" aria-label="Remove photo" onClick={() => setPhotos((x) => x.filter((y) => y.id !== p.id))}>&times;</button></div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <label className="addph">
              <input type="file" accept="image/*" multiple hidden onChange={addPhotos} data-testid="photo-input" />
              <span className="plus">+</span>Add photo
            </label>
          )}
        </div>

        <div className="two">
          <div><label className="lab" htmlFor="d">District</label>
            <select id="d" className="inp" value={f.district} onChange={(e) => set('district', e.target.value)}>{districts.map((d) => <option key={d.name}>{d.name}</option>)}</select></div>
          <div><label className="lab" htmlFor="t2">Town</label>
            <input id="t2" className="inp" value={f.town} onChange={(e) => set('town', e.target.value)} placeholder="e.g. Negombo" /></div>
        </div>
        <button type="button" className="ghost full" onClick={useMyLocation}>{gps ? 'Location set (shown approximately)' : 'Use my location for the map pin'}</button>
        <div className="muted">Without this, the pin goes near the centre of your district.</div>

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

        <label className="lab" htmlFor="ex">Exact address (private, shown after you accept)</label>
        <input id="ex" className="inp" value={f.exact} onChange={(e) => set('exact', e.target.value)} placeholder="House number, road, area" />

        <label className="lab" htmlFor="x">Access notes (private, shown after you accept)</label>
        <textarea id="x" className="inp" rows="2" value={f.access} onChange={(e) => set('access', e.target.value)} placeholder="Gate code, ask the guard, park on the left" />

        {err && <div className="err">{err}</div>}
      </div>
      <div className="bar"><button className="btn" type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save my charger'}</button></div>
    </form>
  )
}
