import { haversine, fmtKm } from '../lib/route.js'
import { districts } from '../data/districts.js'
import { fmtTime } from '../lib/busy.js'

// The first screen after login: chargers listed nearest first.
export default function NearbyList({ chargers, loc, locError, locBusy, onUseMyLocation, onPickDistrict, onOpen, onMap, onPlan, onAdd, filters, filter, onFilter }) {
  const rows = chargers.map((c) => ({ c, km: loc ? haversine([loc.lat, loc.lng], [c.lat, c.lng]) : null }))
  if (loc) rows.sort((a, b) => a.km - b.km)
  const where = !loc ? 'Chargers' : loc.gps ? 'Near you' : `Near ${loc.label}`

  return (
    <div className="view nearby">
      <div className="body">
        <div className="row">
          <h1>{where}</h1>
          <span className="btns"><button className="tripbtn alt" onClick={onPlan}>Plan trip</button><button className="tripbtn" onClick={onMap}>Map</button></span>
        </div>
        <div className="muted">{loc ? `${rows.length} ${rows.length === 1 ? 'charger' : 'chargers'}, closest first. Home charger spots are approximate.` : `${rows.length} ${rows.length === 1 ? 'charger' : 'chargers'}`}</div>

        <div className="chips" style={{ marginTop: 12 }}>
          {filters.map((f) => <button key={f.id} className={'chip' + (filter === f.id ? ' on' : '')} onClick={() => onFilter(f.id)}>{f.label}</button>)}
        </div>

        {!loc && (
          <div className="locbox">
            <b>See the closest chargers first</b>
            {locError && <div className="err" role="alert" style={{ marginTop: 10 }}>{locError}</div>}
            <button className="btn small" style={{ marginTop: 12 }} onClick={onUseMyLocation} disabled={locBusy}>{locBusy ? 'Finding you...' : 'Use my location'}</button>
            <label className="lab" htmlFor="nd">or choose a district</label>
            <select id="nd" className="inp" defaultValue="" onChange={(e) => e.target.value && onPickDistrict(e.target.value)}>
              <option value="" disabled>Choose a district</option>
              {districts.map((d) => <option key={d.name}>{d.name}</option>)}
            </select>
          </div>
        )}
        {loc && !loc.gps && <button className="link" style={{ margin: '10px 0 0', display: 'inline' }} onClick={onUseMyLocation}>Use my location instead</button>}

        {rows.length === 0 && <div className="notice">No chargers match this filter yet.</div>}
        {rows.map(({ c, km }) => (
          <button className="item" key={c.id} onClick={() => onOpen(c.id)}>
            {c.photos && c.photos[0]
              ? <img className="itimg" src={c.photos[0]} alt="" />
              : <span className="itimg ph0"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg></span>}
            <span className="itbody">
              <b>{c.name}</b>
              <small>{c.kind === 'home' ? 'Home' : 'Public'} · {c.area}{c.district ? ', ' + c.district : ''}</small>
              {c.kind === 'home' && <span className={'st ' + (c.busy ? 'busy' : 'free')}>{c.busy ? `Booked, free at ${fmtTime(c.busyUntil)}` : 'Available now'}</span>}
              <span className="tags">{c.connectors.map((t) => <span key={t} className="tag">{t}</span>)}<span className="tag">{c.powerKw} kW</span></span>
            </span>
            <span className="itside">
              {km !== null && <b className="dist">{fmtKm(km)}</b>}
              <span className="itprice">Rs {c.price}<small>/kWh</small></span>
              {c.rating ? <small>&#9733; {c.rating}</small> : null}
            </span>
          </button>
        ))}

        <button className="share" onClick={onAdd}><b>Have an EV charger at home?</b><small>Share it and earn when drivers charge.</small></button>
      </div>
    </div>
  )
}
