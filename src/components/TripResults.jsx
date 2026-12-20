import { fmtTime } from '../lib/busy.js'

const hm = (m) => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')} min`

export default function TripResults({ trip, list, radius, onRadius, carOnly, carConnector, onCarOnly, onOpen, onClear }) {
  return (
    <div className="trip">
      <div className="row">
        <div style={{ minWidth: 0 }}>
          <div className="title tt">{trip.fromName} &rarr; {trip.toName}</div>
          <div className="muted">{Math.round(trip.km)} km · {hm(trip.minutes)} · {list.length} {list.length === 1 ? 'charger' : 'chargers'} on the way</div>
        </div>
        <button className="ghost" onClick={onClear}>Clear</button>
      </div>
      <div className="chips" style={{ marginTop: 10 }}>
        {[2, 5, 10].map((k) => <button key={k} className={'chip' + (radius === k ? ' on' : '')} onClick={() => onRadius(k)}>Within {k} km</button>)}
      </div>
      {carConnector && (
        <label className="check"><input type="checkbox" checked={carOnly} onChange={(e) => onCarOnly(e.target.checked)} /> Only chargers for my car ({carConnector})</label>
      )}
      {list.length === 0 && <div className="notice">No chargers within {radius} km of this route. Try a wider distance{carOnly ? ' or turn off the car filter' : ''}.</div>}
      {list.map(({ charger: c, offKm, alongKm }) => (
        <button className="stop" key={c.id} onClick={() => onOpen(c.id)}>
          <span className="km">{Math.round(alongKm)} km</span>
          <span className="stopname"><b>{c.name}</b><small>{c.kind === 'home' ? 'Home' : 'Public'} · {c.connectors.join(', ')} · {c.powerKw} kW · {offKm < 0.1 ? 'on the route' : offKm.toFixed(1) + ' km off route'}{c.kind === 'home' && c.busy ? ` · booked until ${fmtTime(c.busyUntil)}` : ''}</small></span>
          <span className="stopprice">Rs {c.price}</span>
        </button>
      ))}
    </div>
  )
}
