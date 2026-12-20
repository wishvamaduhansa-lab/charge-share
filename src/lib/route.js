const rad = (d) => (d * Math.PI) / 180
export function haversine(a, b) {
  const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

// For one point: how far is it from the route (km), and how far along the route is the closest spot (km)?
export function nearestOnRoute(point, points, cum) {
  const kx = 111.32 * Math.cos(rad(point[0])), ky = 110.57
  let best = { offKm: Infinity, alongKm: 0 }
  for (let i = 0; i < points.length - 1; i++) {
    const ax = (points[i][1] - point[1]) * kx, ay = (points[i][0] - point[0]) * ky
    const bx = (points[i + 1][1] - point[1]) * kx, by = (points[i + 1][0] - point[0]) * ky
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2))
    const d = Math.hypot(ax + t * dx, ay + t * dy)
    if (d < best.offKm) best = { offKm: d, alongKm: cum[i] + t * (cum[i + 1] - cum[i]) }
  }
  return best
}

// Chargers within maxKm of the route, in driving order.
export function chargersAlong(chargers, points, maxKm) {
  if (!points || points.length < 2) return []
  const cum = [0]
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + haversine(points[i - 1], points[i]))
  return chargers
    .map((charger) => ({ charger, ...nearestOnRoute([charger.lat, charger.lng], points, cum) }))
    .filter((r) => r.offKm <= maxKm)
    .sort((a, b) => a.alongKm - b.alongKm)
}

// 450 m, 1.2 km, 14 km
export const fmtKm = (km) => (km < 1 ? `${Math.max(50, Math.round(km * 20) * 50)} m` : km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`)
