import { useEffect, useState } from 'react'
import { pushSupported, isStandalone, permission, enablePush, disablePush, isSubscribed } from '../lib/push.js'
import { canInstall, promptInstall } from '../lib/install.js'

// Profile card: notifications on/off, and an Install button when the browser offers one.
export default function NotifySettings({ onMessage }) {
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [installable, setInstallable] = useState(canInstall())
  useEffect(() => { isSubscribed().then(setOn).catch(() => {}) }, [])

  const toggle = async () => {
    setBusy(true)
    try { if (on) { await disablePush(); setOn(false) } else { await enablePush(); setOn(true) } } catch (e) { onMessage(e.message) }
    setBusy(false)
  }
  const install = async () => { await promptInstall(); setInstallable(canInstall()) }

  let status
  if (!pushSupported()) status = 'Notifications are not available here. On iPhone, tap Share, then Add to Home Screen, and open the app from your home screen.'
  else if (permission() === 'denied') status = 'Notifications are blocked. Turn them on for this app in your phone or browser settings.'
  else if (!isStandalone() && !on) status = 'Tip: install the app to your home screen for the best alerts.'
  else status = on ? 'You will get alerts for booking requests and replies.' : 'Get alerts for booking requests and replies.'
  const blocked = !pushSupported() || permission() === 'denied'

  return (
    <div className="bk">
      <div className="row"><b>Notifications</b><span className={'badge ' + (on ? 'accepted' : 'cancelled')}>{on ? 'On' : 'Off'}</span></div>
      <div className="muted">{status}</div>
      <div className="actions">
        {!blocked && <button type="button" className="btn small" onClick={toggle} disabled={busy}>{on ? 'Turn off' : 'Turn on'}</button>}
        {installable && <button type="button" className="ghost" onClick={install}>Install app</button>}
      </div>
    </div>
  )
}
