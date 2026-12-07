export default function ChargerCard({ charger: c, onDetails }) {
  return (
    <div className="card">
      <div className="row">
        <div>
          <div className="title">{c.name}</div>
          <div className="muted">{c.kind === 'home' ? 'Home charger' : 'Public charger'} · {c.area}</div>
        </div>
        <div className="price">Rs {c.price}<span>/kWh</span></div>
      </div>
      <div className="tags">
        {c.connectors.map((t) => <span key={t} className="tag">{t}</span>)}
        <span className="tag">{c.powerKw} kW</span>
        <span className="tag amber">{c.rating ? `${c.rating} (${c.reviews})` : 'New'}</span>
      </div>
      <button className="btn" onClick={onDetails}>View details</button>
    </div>
  )
}
