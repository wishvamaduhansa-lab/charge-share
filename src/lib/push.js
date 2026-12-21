import { supabase } from './supabase.js'

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY

export const pushSupported = () => !!KEY && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
export const permission = () => ('Notification' in window ? Notification.permission : 'unsupported')

const toBytes = (s) => {
  const raw = atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

async function save(sub) {
  const j = sub.toJSON()
  const { error } = await supabase.rpc('save_push_subscription', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth })
  if (error) throw error
}

// Must be called from a tap, because browsers only show the permission question after a user action.
export async function enablePush() {
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error(perm === 'denied' ? 'Notifications are blocked. Turn them on for this app in your phone or browser settings.' : 'Notifications were not turned on.')
  const reg = await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(KEY) })
  await save(sub)
}

// After login: make sure this device's subscription belongs to the person now signed in.
export async function syncSubscription() {
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  if (sub) await save(sub)
}

export async function disablePush() {
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  if (sub) { await supabase.rpc('remove_push_subscription', { p_endpoint: sub.endpoint }); await sub.unsubscribe() }
}

export async function isSubscribed() {
  if (!pushSupported() || permission() !== 'granted') return false
  const reg = await navigator.serviceWorker.ready
  return !!(await reg.pushManager.getSubscription())
}

// Asks the server to notify the other person. Failures are ignored: the booking itself already worked.
export function notifyBooking(bookingId, event) {
  supabase.functions.invoke('notify', { body: { booking_id: bookingId, event } }).catch(() => {})
}

// ---- checks for Profile > Check notifications
export async function diagnose() {
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null
  const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null
  return {
    keySet: !!KEY,
    browser: 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window,
    permission: permission(),
    installed: isStandalone(),
    worker: !!(reg && reg.active),
    subscribed: !!sub,
  }
}

// Shows a notification straight from this phone, without the server. Tests the phone's own settings (pop-up and sound).
export async function localTest() {
  const reg = await navigator.serviceWorker.ready
  await reg.showNotification('Test notification', { body: 'If you can see and hear this, your phone allows alerts from this app.', icon: '/icons/icon-192.png', badge: '/icons/badge-96.png', tag: 'local-test', renotify: true, vibrate: [200, 100, 200], data: { tab: 'bookings' } })
}

// Asks the server to send a real push to this person's phones, and explains what went wrong if it did not work.
export async function serverTest() {
  const { data, error } = await supabase.functions.invoke('notify', { body: { event: 'test' } })
  if (error) {
    const status = error.context && error.context.status
    if (status === 404) return { ok: false, text: 'The notification sender is not deployed yet. Run: npx supabase functions deploy notify --no-verify-jwt' }
    let detail = error.message
    try { const j = await error.context.json(); if (j && j.error) detail = j.error } catch { /* keep the generic message */ }
    return { ok: false, text: `The server said: ${detail}` }
  }
  if (data.vapidPublicKey && KEY && data.vapidPublicKey !== KEY) return { ok: false, text: `The keys do not match. The app uses ${KEY.slice(0, 8)}... but the server uses ${data.vapidPublicKey.slice(0, 8)}.... Put the same public key in Vercel (VITE_VAPID_PUBLIC_KEY) and in the Supabase secrets, then redeploy.` }
  if (!data.devices) return { ok: false, text: 'The server has no saved phone for your account. Turn notifications off and on again in Profile.' }
  if (data.failed && data.failed.length) { const f = data.failed[0]; return { ok: false, text: `The phone's push service refused it (code ${f.status || 'unknown'}). ${f.status === 401 || f.status === 403 ? 'This usually means the public and private keys do not belong together.' : f.message}` } }
  if (data.sent) return { ok: true, text: 'Sent. It should appear in a few seconds. If nothing shows or makes a sound, check this app\'s notification settings on the phone.' }
  return { ok: false, text: 'Nothing was sent. Your old saved phone may have expired. Turn notifications off and on again.' }
}
