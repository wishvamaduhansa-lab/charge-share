// Free OpenStreetMap services: Nominatim (place search) and the OSRM demo server (driving routes).
// Nominatim's rules: search only when the user asks (no search-as-you-type), at most 1 request per second.
let last = 0
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function throttled(url) {
  const wait = last + 1100 - Date.now()
  if (wait > 0) await sleep(wait)
  last = Date.now()
  return fetch(url)
}

export async function searchPlaces(q) {
  let r
  try { r = await throttled(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=lk&q=${encodeURIComponent(q)}`) } catch { throw new Error('Could not reach the place search. Check your internet connection.') }
  if (!r.ok) throw new Error('Place search is busy. Please try again in a moment.')
  return (await r.json()).map((d) => ({ name: d.display_name.split(', ').slice(0, 3).join(', '), lat: Number(d.lat), lng: Number(d.lon) }))
}

export const getMyLocation = () => new Promise((res, rej) => {
  if (!navigator.geolocation) return rej(new Error('Location is not available on this device. Type a starting place instead.'))
  navigator.geolocation.getCurrentPosition((p) => res({ name: 'My location', lat: p.coords.latitude, lng: p.coords.longitude }),
    () => rej(new Error('Could not get your location. Allow location access, or type a starting place.')))
})

export async function getRoute(from, to) {
  let r
  try { r = await fetch(`https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`) } catch { throw new Error('Could not reach the route service. Check your internet connection.') }
  if (!r.ok) throw new Error('The route service is busy. Please try again in a moment.')
  const j = await r.json()
  if (j.code !== 'Ok' || !j.routes.length) throw new Error('No driving route found between those places.')
  const rt = j.routes[0]
  return { points: rt.geometry.coordinates.map(([lng, lat]) => [lat, lng]), km: rt.distance / 1000, minutes: rt.duration / 60 }
}
