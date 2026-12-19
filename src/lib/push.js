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
