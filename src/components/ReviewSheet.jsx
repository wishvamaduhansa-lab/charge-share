import { useState } from 'react'
import { useBackClose } from '../lib/back.js'

export default function ReviewSheet({ booking, onSubmit, onClose }) {
  useBackClose(true, onClose)
  const [n, setN] = useState(5)
  const [text, setText] = useState('')
  return (
    <div className="sheetbg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="title">How was your charge?</div>
        <div className="muted">{booking.chargerName} · {booking.area}</div>
        <div className="starpick">{[1, 2, 3, 4, 5].map((i) => <button key={i} aria-label={`${i} stars`} className={i <= n ? 'on' : ''} onClick={() => setN(i)}>{'\u2605'}</button>)}</div>
        <label className="lab" htmlFor="rv">Comment (optional)</label>
        <textarea id="rv" className="inp" rows="3" value={text} onChange={(e) => setText(e.target.value)} placeholder="Easy to find, friendly host..." />
        <button className="btn" onClick={() => onSubmit({ stars: n, text: text.trim() })}>Submit review</button>
        <button className="link" onClick={onClose}>Skip for now</button>
      </div>
    </div>
  )
}
