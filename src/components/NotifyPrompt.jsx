import { useState } from 'react'
import { pushSupported, isStandalone, permission, enablePush } from '../lib/push.js'
import { useBackClose } from '../lib/back.js'

const KEY = 'chargeshare-push-asked'

// Shown once after the app is installed on the phone, asking to turn on booking alerts.
export default function NotifyPrompt({ onMessage }) {
  const [hidden, setHidden] = useState(() => { try { return Number(localStorage.getItem(KEY)) > Date.now() } catch { return false } })
  const [busy, setBusy] = useState(false)
  const show = !(hidden || !pushSupported() || !isStandalone() || permission() !== 'default')
  const later = () => { try { localStorage.setItem(KEY, String(Date.now() + 3 * 864e5)) } catch { /* ignore */ } setHidden(true) }
  useBackClose(show, later)
  if (!show) return null
  const turnOn = async () => {
    setBusy(true)
    try { await enablePush(); onMessage('Notifications are on.') } catch (e) { onMessage(e.message) }
    setBusy(false); setHidden(true)
  }
  return (
    <div className="sheetbg">
      <div className="sheet" role="dialog" aria-label="Turn on notifications">
        <div className="logo small"><svg width="30" height="30" viewBox="0 0 24 24" fill="#fff"><path d="M13 2 4 14h6l-1 8 9-12h-6z" /></svg></div>
        <div className="title">Turn on notifications?</div>
        <div className="muted">Get an alert when someone requests your charger, and when a host accepts your booking. You can change this any time in Profile.</div>
        <button className="btn" onClick={turnOn} disabled={busy}>{busy ? 'One moment...' : 'Turn on notifications'}</button>
        <button className="link" onClick={later}>Not now</button>
      </div>
    </div>
  )
}
