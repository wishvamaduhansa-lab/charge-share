import { range } from '../lib/time.js'
import Avatar from './Avatar.jsx'

export default function HostView({ myChargers, bookings, onDecide, onRemove, onAdd }) {
  const ids = myChargers.map((c) => c.id)
  const mine = bookings.filter((b) => ids.includes(b.chargerId) && b.driver !== 'You')
  const pending = mine.filter((b) => b.status === 'pending')
  const accepted = mine.filter((b) => b.status === 'accepted' || b.status === 'completed')
  const earned = accepted.reduce((s, b) => s + b.cost, 0)
  return (
    <div className="view">
      <div className="body">
        <h1>Host dashboard</h1>
        {myChargers.length === 0 ? (
          <><div className="notice">You have not added a charger yet.</div><button className="btn" onClick={onAdd}>Add my charger</button></>
        ) : (
          <>
            <div className="earn"><small>Accepted bookings</small><div className="big">Rs {earned.toLocaleString()}</div><small>{accepted.length} accepted · {pending.length} waiting</small></div>
            <h2>Your chargers</h2>
            {myChargers.map((c) => <div className="bk" key={c.id}><b>{c.name}</b><div className="muted">{c.area} · Rs {c.price}/kWh · {c.hours}</div></div>)}
            <h2>Booking requests</h2>
            {mine.length === 0 && <div className="muted">No requests yet. New requests appear here within a few seconds.</div>}
            {mine.map((b) => (
              <div className="bk" key={b.id}>
                <div className="row"><div className="who"><Avatar url={b.driverAvatar} name={b.driver} size={40} /><b>{b.driver}{b.car ? ' · ' + b.car : ''}</b></div><span className={'badge ' + b.status}>{b.status}</span></div>
                <div className="muted">{b.chargerName} · {b.day} · {range(b)} · Rs {b.cost}</div>
                {b.status === 'pending' && (
                  <div className="actions"><button className="btn small" onClick={() => onDecide(b.id, 'accepted')}>Accept</button><button className="ghost" onClick={() => onDecide(b.id, 'declined')}>Decline</button></div>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
