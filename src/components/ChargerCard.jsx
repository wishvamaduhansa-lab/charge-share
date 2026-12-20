import { fmtTime } from '../lib/busy.js'

export default function ChargerCard({ charger: c, onDetails, onClose }) {
  return (
    <div className="card">
      {onClose && <button className="x" aria-label="Close" onClick={onClose}>&times;</button>}
      <div className="row">
        <div className="who">
          {c.photos && c.photos[0] && <img className="thumb" src={c.photos[0]} alt="" />}
          <div>
            <div className="title">{c.name}</div>
            <div className="muted">{c.kind === 'home' ? 'Home charger' : 'Public charger'} · {c.area}{c.district ? ', ' + c.district : ''}</div>
          </div>
        </div>
        <div className="price">Rs {c.price}<span>/kWh</span></div>
      </div>
      <div className="tags">
        {c.connectors.map((t) => <span key={t} className="tag">{t}</span>)}
        <span className="tag">{c.powerKw} kW</span>
        <span className="tag amber">{c.rating ? `${c.rating} (${c.reviews})` : 'New'}</span>
        {c.kind === 'home' && <span className={'tag ' + (c.busy ? 'busyt' : 'freet')}>{c.busy ? `Booked until ${fmtTime(c.busyUntil)}` : 'Available now'}</span>}
      </div>
      <button className="btn" onClick={onDetails}>View details</button>
    </div>
  )
}
