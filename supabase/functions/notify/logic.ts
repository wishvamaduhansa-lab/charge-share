// Decides who should be notified, and what to say. Kept separate from index.ts so it can be tested on its own.
export type Booking = {
  id: string
  status: string
  driver_id: string
  start_at: string
  charger: { name: string; host_id: string | null } | null
  driver: { full_name: string } | null
}
export type Decision =
  | { ok: false; reason: string }
  | { ok: true; targetId: string; title: string; body: string; tab: 'host' | 'bookings' }

const when = (iso: string) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso))

export function decide(b: Booking | null, callerId: string, event: string): Decision {
  if (!b || !b.charger) return { ok: false, reason: 'Booking not found' }
  const hostId = b.charger.host_id
  if (!hostId) return { ok: false, reason: 'This charger has no host' }
  const place = b.charger.name
  const driver = (b.driver && b.driver.full_name) || 'A driver'
  const at = when(b.start_at)

  switch (event) {
    case 'requested':
      if (callerId !== b.driver_id || b.status !== 'pending') return { ok: false, reason: 'Not allowed' }
      return { ok: true, targetId: hostId, tab: 'host', title: 'New booking request', body: `${driver} wants to charge at ${place} on ${at}.` }
    case 'cancelled':
      if (callerId !== b.driver_id || b.status !== 'cancelled') return { ok: false, reason: 'Not allowed' }
      return { ok: true, targetId: hostId, tab: 'host', title: 'Booking cancelled', body: `${driver} cancelled the booking at ${place} on ${at}.` }
    case 'accepted':
      if (callerId !== hostId || b.status !== 'accepted') return { ok: false, reason: 'Not allowed' }
      return { ok: true, targetId: b.driver_id, tab: 'bookings', title: 'Booking accepted', body: `${place} accepted your booking for ${at}. The address and gate notes are in your bookings.` }
    case 'declined':
      if (callerId !== hostId || b.status !== 'declined') return { ok: false, reason: 'Not allowed' }
      return { ok: true, targetId: b.driver_id, tab: 'bookings', title: 'Booking declined', body: `${place} could not take your booking for ${at}. Try another time or charger.` }
    default:
      return { ok: false, reason: 'Unknown event' }
  }
}
