import { useEffect, useState } from 'react'

const START = 30 // the car starts at 30% in this demo
const R = 70, C = 2 * Math.PI * R

export default function ChargingView({ charger: c, user, onStop }) {
  const battery = Number(user.car && user.car.batteryKwh) || 40
  const [min, setMin] = useState(0)
  const speed = Math.round(c.powerKw * 0.85 * 10) / 10
  const needed = battery * (1 - START / 100)
  const kwh = Math.min(needed, Math.round((speed * min) / 60 * 100) / 100)
  const pct = Math.min(100, START + (kwh / battery) * 100)
  const done = kwh >= needed
  const cost = Math.round(kwh * c.price)

  useEffect(() => {
    if (done) return undefined
    const t = setInterval(() => setMin((m) => m + 2), 1000) // 1 second = 2 minutes
    return () => clearInterval(t)
  }, [done])

  return (
    <div className="detail charging">
      <div className="body">
        <div className="muted">{done ? 'Charging complete' : 'Charging now'}</div>
        <h1>{c.name}</h1>
        <div className="muted">{c.area} · {c.connectors[0]} · {c.powerKw} kW</div>
        <div className="ring">
          <svg width="190" height="190" viewBox="0 0 190 190">
            <circle cx="95" cy="95" r={R} fill="none" stroke="#DDE5E0" strokeWidth="14" />
            <circle cx="95" cy="95" r={R} fill="none" stroke="#0F7B5F" strokeWidth="14" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 95 95)" />
          </svg>
          <div className="ringtxt"><b>{Math.round(pct)}%</b><small>{done ? 'Full' : 'In flow'}</small></div>
        </div>
        <div className="grid">
          <div className="cell"><small>Speed</small><b>{done ? 0 : speed} kW</b></div>
          <div className="cell"><small>Energy</small><b>{kwh.toFixed(1)} kWh</b></div>
          <div className="cell"><small>Time</small><b>{Math.floor(min / 60)}h {String(min % 60).padStart(2, '0')}m</b></div>
          <div className="cell"><small>Cost so far</small><b>Rs {cost}</b></div>
        </div>
        <div className="muted" style={{ marginTop: 14 }}>Demo speed: 1 second here is 2 minutes of real charging.</div>
      </div>
      <div className="bar"><button className={'btn' + (done ? '' : ' danger')} onClick={() => onStop({ kwh: Math.round(kwh * 10) / 10, minutes: min, cost })}>{done ? 'Finish' : 'Stop charging'}</button></div>
    </div>
  )
}
