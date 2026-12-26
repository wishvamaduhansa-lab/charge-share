import { useState } from 'react'
import { useBackClose } from '../lib/back.js'
import { startOptions, estimate, fmtH, isoDay, clash } from '../lib/time.js'

export default function BookingSheet({ charger: c, bookings, onSubmit, onClose }) {
  useBackClose(true, onClose)
  const [day, setDay] = useState('Today')
  const [hours, setHours] = useState(2)
  const opts = startOptions(c, hours, day)
  const [startH, setStartH] = useState(null)
  const start = opts.includes(startH) ? startH : opts[0]
  const est = estimate(c, hours)
  const probe = { chargerId: c.id, date: isoDay(day === 'Today' ? 0 : 1), startH: start, hours }
  const taken = start !== undefined && bookings.some((b) => b.status === 'accepted' && clash(b, probe))
  const canSend = start !== undefined && !taken

  return (
    <div className="sheetbg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="title">Request a slot</div>
        <div className="muted">{c.name} · {c.area} · open {c.hours}</div>

        <div className="lab">Day</div>
        <div className="tags">{['Today', 'Tomorrow'].map((d) => <button key={d} className={'chip' + (day === d ? ' on' : '')} onClick={() => setDay(d)}>{d}</button>)}</div>

        <div className="lab">How long</div>
        <div className="tags">{[1, 2, 3].map((h) => <button key={h} className={'chip' + (hours === h ? ' on' : '')} onClick={() => setHours(h)}>{h} hr</button>)}</div>

        <div className="lab">Start time</div>
        {opts.length === 0
          ? <div className="notice">No slots left for this choice. Try another day or a shorter time.</div>
          : <div className="tags">{opts.map((h) => <button key={h} className={'chip' + (start === h ? ' on' : '')} onClick={() => setStartH(h)}>{fmtH(h)}</button>)}</div>}

        {taken && <div className="err">This slot is already booked. Pick another time.</div>}
        {canSend && <div className="estimate">Estimated: about {est.kwh} kWh · <b>Rs {est.cost}</b></div>}
        <button className="btn" disabled={!canSend} onClick={() => onSubmit({ day, startH: start, hours })}>Send request</button>
      </div>
    </div>
  )
}
