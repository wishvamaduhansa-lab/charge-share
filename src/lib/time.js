const pad = (n) => String(n).padStart(2, '0')
export const localISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const isoDay = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return localISO(d) }
// "14:30" or "14:30:00" -> "2:30 PM"
export const t12 = (t) => { const [h, m] = String(t).split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}` }
// "Today" or "Tomorrow" at a whole hour -> a Date in the phone's local time
export const slotDate = (day, startH) => { const d = new Date(); d.setDate(d.getDate() + (day === 'Today' ? 0 : 1)); d.setHours(startH, 0, 0, 0); return d }
export const dayLabel = (d) => { const iso = localISO(d); return iso === isoDay(0) ? 'Today' : iso === isoDay(1) ? 'Tomorrow' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }
export const fmtH = (h) => { const hh = Math.floor(h), m = Math.round((h - hh) * 60); return `${(hh % 12) || 12}:${pad(m)} ${hh % 24 < 12 ? 'AM' : 'PM'}` }
export const range = (b) => `${fmtH(b.startH)} - ${fmtH(b.startH + b.hours)}`

// "2:00 PM - 8:00 PM" -> { start: 14, end: 20 }. "Open 24 hours" -> 0 to 24.
export function parseHours(str) {
  if (/24/.test(str)) return { start: 0, end: 24 }
  const m = str.match(/(\d+):(\d+) (AM|PM) - (\d+):(\d+) (AM|PM)/)
  if (!m) return { start: 8, end: 18 }
  const c = (h, mi, ap) => (Number(h) % 12) + (ap === 'PM' ? 12 : 0) + Number(mi) / 60
  return { start: c(m[1], m[2], m[3]), end: c(m[4], m[5], m[6]) }
}

// Start times (whole hours) that fit inside the host's available hours.
export function startOptions(charger, hours, day) {
  const { start, end } = parseHours(charger.hours)
  const now = new Date().getHours()
  const out = []
  for (let h = Math.ceil(start); h + hours <= end; h++) if (day !== 'Today' || h > now) out.push(h)
  return out
}

// Rough estimate: the car draws about 85% of the charger's power.
export function estimate(charger, hours) {
  const kwh = Math.round(charger.powerKw * hours * 0.85 * 10) / 10
  return { kwh, cost: Math.round(kwh * charger.price) }
}

export const clash = (a, b) => a.chargerId === b.chargerId && a.date === b.date && a.startH < b.startH + b.hours && b.startH < a.startH + a.hours
