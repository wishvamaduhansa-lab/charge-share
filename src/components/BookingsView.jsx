import { range } from '../lib/time.js'
import { fmtTime } from '../lib/busy.js'

export default function BookingsView({ bookings, chargers, onCancel, onStart, onRate }) {
  const mineList = bookings.filter((b) => b.driver === 'You')
  return (
    <div className="view">
      <div className="body">
        <h1>My bookings</h1>
        <div className="muted">Requests you sent to hosts.</div>
        {mineList.length === 0 && <div className="notice">No bookings yet. Open a home charger on the map and tap Request booking.</div>}
        {mineList.map((b) => {
          const c = chargers.find((x) => x.id === b.chargerId)
          return (
            <div className="bk" key={b.id}>
              <div className="row"><b>{b.chargerName}</b><span className={'badge ' + b.status}>{b.status}</span></div>
              <div className="muted">{b.area} · {b.day} · {range(b)} · about Rs {b.cost}</div>
              {b.status === 'accepted' && <div className="access"><b>Access details</b><br />{(c && c.access) || 'The host has not added an address or gate notes.'}</div>}
              {b.status === 'accepted' && b.startedAt && <div className="muted">Charging started at {fmtTime(new Date(b.startedAt))}</div>}
              {b.status === 'completed' && <div className="muted">Charged {b.kwh} kWh{b.startPct != null && b.endPct != null ? ` (${b.startPct}% to ${b.endPct}%)` : ''} in {Math.floor(b.minutes / 60)}h {b.minutes % 60}m · paid Rs {b.cost}</div>}
              {b.status === 'declined' && <div className="muted">The host could not take this slot.</div>}
              <div className="actions">
                {b.status === 'accepted' && <button className="btn small" onClick={() => onStart(b.id)}>{b.startedAt ? 'Open charging screen' : 'Start charging'}</button>}
                {b.status === 'completed' && !b.reviewed && <button className="btn small" onClick={() => onRate(b.id)}>Rate this charger</button>}
                {(b.status === 'pending' || b.status === 'accepted') && <button className="ghost" onClick={() => onCancel(b.id)}>Cancel booking</button>}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
