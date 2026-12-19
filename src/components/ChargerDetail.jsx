import { stars } from '../lib/rating.js'

export default function ChargerDetail({ charger: c, reviewList = [], onBack, onRequest, onRemove }) {
  const isHome = c.kind === 'home'
  return (
    <div className="detail">
      <button className="back" onClick={onBack}>&larr; Back to map</button>
      {c.photos && c.photos.length > 0
        ? <div className="photos">{c.photos.map((u) => <img key={u} src={u} alt="The charging place" />)}</div>
        : <div className="hero"><span>{isHome ? 'Home charger' : 'Public charger'}</span></div>}
      <div className="body">
        <h1>{c.name}</h1>
        <div className="muted">{c.area}{c.district ? ', ' + c.district : ''} · Hosted by {c.host}</div>
        <div className="grid">
          <div className="cell"><small>Connector</small><b>{c.connectors.join(', ')}</b></div>
          <div className="cell"><small>Power</small><b>{c.powerKw} kW</b></div>
          <div className="cell"><small>Price</small><b>Rs {c.price} per kWh</b></div>
          <div className="cell"><small>Available</small><b>{c.hours}</b></div>
        </div>
        <div className="muted" style={{ marginTop: 10 }}>{c.rating ? `${c.rating} rating from ${c.reviews} reviews` : 'No reviews yet'}</div>
        {c.rules.length > 0 && (<><h2>House rules</h2><ul>{c.rules.map((r) => <li key={r}>{r}</li>)}</ul></>)}
        {c.mine && c.access && (<><h2>Your private access notes</h2><div className="cell">{c.access}</div><div className="muted">Only you can see this. Drivers will see it after you accept their booking.</div></>)}
        {reviewList.length > 0 && (<><h2>Recent reviews</h2>{reviewList.slice(-3).reverse().map((r) => <div className="bk" key={r.id}><span className="starline">{stars(r.stars)}</span> <b>{r.who}</b>{r.text && <div className="muted">{r.text}</div>}</div>)}</>)}
        {isHome && !c.mine && <div className="notice">Only the area is shown. The exact address and gate notes will be shown after the host accepts your request.</div>}
      </div>
      <div className="bar">
        {c.mine
          ? <button className="btn danger" onClick={onRemove}>Remove my charger</button>
          : <button className="btn" onClick={onRequest}>{isHome ? 'Request booking' : 'Get directions'}</button>}
      </div>
    </div>
  )
}
