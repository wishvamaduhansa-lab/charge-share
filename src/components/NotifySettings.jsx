import { useEffect, useState } from 'react'
import { pushSupported, isStandalone, permission, enablePush, disablePush, isSubscribed, diagnose, localTest, serverTest } from '../lib/push.js'
import { canInstall, promptInstall } from '../lib/install.js'

// Profile card: notifications on/off, and an Install button when the browser offers one.
export default function NotifySettings({ onMessage }) {
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [installable, setInstallable] = useState(canInstall())
  const [diag, setDiag] = useState(null)
  const [result, setResult] = useState(null)
  const [testing, setTesting] = useState('')
  useEffect(() => { isSubscribed().then(setOn).catch(() => {}) }, [])

  const toggle = async () => {
    setBusy(true)
    try { if (on) { await disablePush(); setOn(false) } else { await enablePush(); setOn(true) } } catch (e) { onMessage(e.message) }
    setBusy(false)
  }
  const check = async () => { setResult(null); setDiag(await diagnose()) }
  const run = async (which) => {
    setTesting(which); setResult(null)
    try {
      if (which === 'phone') { await localTest(); setResult({ ok: true, text: 'Sent from this phone. Did you see and hear it? If not, open your phone settings, then Notifications, find this app, and turn on Allow, Sound and Pop-up (or Banners).' }) }
      else setResult(await serverTest())
    } catch (e) { setResult({ ok: false, text: e.message }) }
    setTesting('')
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
      <button type="button" className="link" style={{ margin: '12px 0 0' }} onClick={check}>Check notifications</button>
      {diag && (
        <div className="diagbox">
          <ul className="diag">
            <li className={diag.keySet ? 'ok' : 'no'}>Notification key in the app</li>
            <li className={diag.browser ? 'ok' : 'no'}>This browser supports notifications</li>
            <li className={diag.permission === 'granted' ? 'ok' : 'no'}>Permission allowed ({diag.permission})</li>
            <li className={diag.worker ? 'ok' : 'no'}>Background service running</li>
            <li className={diag.subscribed ? 'ok' : 'no'}>This phone is registered</li>
            <li className={diag.installed ? 'ok' : 'info'}>Installed on the home screen ({diag.installed ? 'yes' : 'no'})</li>
          </ul>
          <div className="actions">
            <button type="button" className="ghost" onClick={() => run('phone')} disabled={!!testing || !diag.worker}>{testing === 'phone' ? 'Sending...' : 'Test on this phone'}</button>
            <button type="button" className="ghost" onClick={() => run('server')} disabled={!!testing}>{testing === 'server' ? 'Sending...' : 'Test from server'}</button>
          </div>
          {result && <div className={result.ok ? 'access' : 'err'} role="status">{result.text}</div>}
        </div>
      )}
    </div>
  )
}
