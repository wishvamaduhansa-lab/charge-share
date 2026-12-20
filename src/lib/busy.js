// Is a home charger free right now, or booked? Works out the answer from the list of booked time slots.
export const fmtTime = (d) => d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })

export function busyInfo(c, rows, nowMs) {
  const none = { busy: false, busyUntil: null, nextAt: null, slots: [] }
  if (c.kind !== 'home') return none // company chargers have no booking list, so no status is shown
  const mine = rows
    .filter((r) => r.charger_id === c.id)
    .map((r) => ({ s: new Date(r.start_at).getTime(), e: new Date(r.end_at).getTime(), started: !!r.started }))
    .filter((x) => x.e > nowMs)
    .sort((a, b) => a.s - b.s)
  const inUse = mine.filter((x) => x.started || (x.s <= nowMs && x.e > nowMs))
  const next = mine.find((x) => !inUse.includes(x) && x.s > nowMs)
  return {
    busy: inUse.length > 0,
    busyUntil: inUse.length ? new Date(Math.max(...inUse.map((x) => x.e))) : null,
    nextAt: next ? new Date(next.s) : null,
    slots: mine.map((x) => ({ start: new Date(x.s), end: new Date(x.e) })),
  }
}
