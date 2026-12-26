import { useEffect, useState } from 'react'
import BatterySheet from './BatterySheet.jsx'
import { useBackClose } from '../lib/back.js'

const R = 70, C = 2 * Math.PI * R
const clock = (s) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

// Time is real: it counts from the moment the driver tapped Start, even if the app was closed in between.
export default function ChargingView({ booking, charger: c, user, onStop, onClose }) {
  useBackClose(true, onClose) // Back leaves this screen; the session keeps running and the booking shows Open charging screen
  const battery = Number(user.car && user.car.batteryKwh) || 40
  const start = booking.startPct
  const [now, setNow] = useState(() => Date.now())
  const [stopping, setStopping] = useState(false)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])

  const sec = Math.max(0, Math.floor((now - booking.startedAt) / 1000))
  const speed = Math.round(c.powerKw * 0.85 * 10) / 10 // the car draws about 85% of the charger's power
  const needed = battery * (1 - start / 100)
  const kwh = Math.min(needed, (speed * sec) / 3600)
  const pct = Math.min(100, start + (kwh / battery) * 100)
  const full = kwh >= needed - 1e-9
  const cost = Math.round(kwh * c.price)

  const finish = (endPct) => {
    const used = Math.round(((endPct - start) / 100) * battery * 10) / 10
    onStop({ endPct, kwh: used, minutes: Math.floor(sec / 60), cost: Math.round(used * c.price) })
  }

  return (
    <div className="detail charging">
      <div className="body">
        <div className="muted">{full ? 'Battery full (estimated)' : 'Charging now'}</div>
        <h1>{c.name}</h1>
        <div className="muted">{c.area} · {c.connectors[0]} · {c.powerKw} kW</div>
        <div className="ring">
          <svg width="190" height="190" viewBox="0 0 190 190" aria-hidden="true">
            <circle cx="95" cy="95" r={R} fill="none" stroke="#DDE5E0" strokeWidth="14" />
            <circle cx="95" cy="95" r={R} fill="none" stroke="#0A5C4B" strokeWidth="14" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 95 95)" />
          </svg>
          <div className="ringtxt"><b>{Math.round(pct)}%</b><small>estimated</small></div>
        </div>
        <div className="grid">
          <div className="cell"><small>Time charging</small><b data-testid="timer">{clock(sec)}</b></div>
          <div className="cell"><small>Started at</small><b>{start}%</b></div>
          <div className="cell"><small>Energy (estimate)</small><b>{kwh.toFixed(1)} kWh</b></div>
          <div className="cell"><small>Cost so far</small><b>Rs {cost}</b></div>
        </div>
        <div className="muted" style={{ marginTop: 14 }}>The battery percentage and energy are estimates from the charger's power. You enter your real battery level when you stop, and the final cost is worked out from that.{!(user.car && user.car.batteryKwh) ? ' Set your car\'s battery size in Profile for better estimates.' : ''}</div>
      </div>
      <div className="bar"><button className={'btn' + (full ? '' : ' danger')} onClick={() => setStopping(true)}>{full ? 'Finish' : 'Stop charging'}</button></div>
      {stopping && <BatterySheet title="Stop charging" text="What is your car's battery level now? Check the car's dashboard or app." initial={Math.min(100, Math.round(pct))} min={start} confirm="Finish and see the cost" onSubmit={finish} onClose={() => setStopping(false)} />}
    </div>
  )
}
