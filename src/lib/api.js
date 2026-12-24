import { supabase } from './supabase.js'
import { t12, localISO, dayLabel } from './time.js'

const must = ({ data, error }) => { if (error) throw error; return data }

// ---- reading
export const getProfile = async (id) => must(await supabase.from('profiles').select('*').eq('id', id).single())
export const createProfile = async (id, name) => must(await supabase.from('profiles').insert({ id, full_name: name }))
export async function saveAvatar(userId, blob) {
  const path = `${userId}/avatar-${Date.now()}.jpg` // a new name each time, so the new picture shows straight away
  const up = await supabase.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg' })
  if (up.error) throw up.error
  const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
  must(await supabase.from('profiles').update({ avatar_url: url }).eq('id', userId))
  try { // tidy up older photos (best effort)
    const { data: old } = await supabase.storage.from('avatars').list(userId)
    const stale = (old || []).map((f) => `${userId}/${f.name}`).filter((p) => p !== path)
    if (stale.length) await supabase.storage.from('avatars').remove(stale)
  } catch { /* not important */ }
}
export const listChargers = async () => must(await supabase.from('chargers').select('*, host:profiles(full_name, avatar_url)').order('created_at'))
export const listPrivate = async () => must(await supabase.from('charger_private').select('*'))
export const listBookings = async () => must(await supabase.from('bookings').select('*, charger:chargers(name, area, host_id), driver:profiles(full_name, car_model, avatar_url)').order('created_at', { ascending: false }))
export async function listBusy() {
  const { data, error } = await supabase.rpc('charger_busy')
  return error ? [] : data // if update_6.sql has not been run yet, just show no status
}
export const listReviews = async () => must(await supabase.from('reviews').select('*, author:profiles(full_name)').order('created_at'))
export async function bookedSlots(chargerId) {
  const { data, error } = await supabase.rpc('booked_slots', { p_charger: chargerId })
  return error ? [] : data // if the extra SQL has not been run yet, just skip this check
}

// ---- writing
export const saveProfile = async (id, u) => must(await supabase.from('profiles').update({ full_name: u.name, car_model: u.car.model, car_connector: u.car.connector, car_battery_kwh: u.car.batteryKwh }).eq('id', id))
export async function addCharger(userId, p) {
  const row = must(await supabase.from('chargers').insert({
    host_id: userId, kind: 'home', name: p.name, area: p.area, district: p.district, lat: p.lat, lng: p.lng, connectors: p.connectors,
    power_kw: p.powerKw, price_per_kwh: p.price, available_from: p.from, available_to: p.to, house_rules: p.rules,
  }).select('id').single())
  must(await supabase.from('charger_private').insert({ charger_id: row.id, exact_address: p.exact, access_notes: p.access }))
  let photoFailed = false
  if (p.photos && p.photos.length) {
    try {
      const urls = []
      for (const [i, blob] of p.photos.entries()) {
        const path = `${userId}/${row.id}-${i}.jpg`
        const { error } = await supabase.storage.from('charger-photos').upload(path, blob, { contentType: 'image/jpeg' })
        if (error) throw error
        urls.push(supabase.storage.from('charger-photos').getPublicUrl(path).data.publicUrl)
      }
      must(await supabase.from('chargers').update({ photo_urls: urls }).eq('id', row.id))
    } catch { photoFailed = true } // the charger itself is saved; only the photos failed
  }
  return { id: row.id, photoFailed }
}
export async function deleteCharger(id, photoUrls = []) {
  must(await supabase.from('chargers').delete().eq('id', id))
  const paths = photoUrls.map((u) => u.split('/charger-photos/')[1]).filter(Boolean)
  if (paths.length) await supabase.storage.from('charger-photos').remove(paths) // best effort
}
export const createBooking = async (b) => must(await supabase.from('bookings').insert(b).select('id').single()).id
export const setBookingStatus = async (id, status) => must(await supabase.from('bookings').update({ status }).eq('id', id))
export const finishBooking = async (id, r) => must(await supabase.from('bookings').update({ status: 'completed', actual_kwh: r.kwh, actual_cost: r.cost, actual_minutes: r.minutes, end_battery_pct: r.endPct }).eq('id', id))
export const markStarted = async (id, startPct, alreadyStarted) => must(await supabase.from('bookings').update(alreadyStarted ? { start_battery_pct: startPct } : { charging_started_at: new Date().toISOString(), start_battery_pct: startPct }).eq('id', id))
export const addReview = async (r) => must(await supabase.from('reviews').insert(r))

// ---- database rows -> the shapes the screens use
export const toCharger = (r, userId, priv) => ({
  id: r.id, kind: r.kind, name: r.name, area: r.area, district: r.district || '', photos: r.photo_urls || [], lat: r.lat, lng: r.lng, connectors: r.connectors,
  powerKw: Number(r.power_kw), price: Number(r.price_per_kwh),
  host: r.kind === 'public' ? 'Public' : (r.host && r.host.full_name) || 'Host', hostAvatar: (r.host && r.host.avatar_url) || null,
  mine: r.host_id === userId, rating: null, reviews: 0,
  hours: r.open_24h ? 'Open 24 hours' : `${t12(r.available_from)} - ${t12(r.available_to)}`,
  rules: r.house_rules || [],
  access: priv ? [priv.exact_address, priv.access_notes].filter(Boolean).join(' \u00b7 ') : '',
})

export function toBooking(r, userId, reviewedIds) {
  const s = new Date(r.start_at), e = new Date(r.end_at)
  return {
    id: r.id, chargerId: r.charger_id, chargerName: (r.charger && r.charger.name) || 'Charger', area: (r.charger && r.charger.area) || '',
    chargerMine: !!r.charger && r.charger.host_id === userId,
    driver: r.driver_id === userId ? 'You' : (r.driver && r.driver.full_name) || 'Driver', car: (r.driver && r.driver.car_model) || '', driverAvatar: (r.driver && r.driver.avatar_url) || null,
    day: dayLabel(s), date: localISO(s), startH: s.getHours() + s.getMinutes() / 60, hours: (e - s) / 36e5,
    kwh: Number(r.actual_kwh ?? r.est_kwh ?? 0), cost: Math.round(Number(r.actual_cost ?? r.est_cost ?? 0)), minutes: r.actual_minutes || 0,
    status: r.status, reviewed: reviewedIds.has(r.id),
    startedAt: r.charging_started_at ? new Date(r.charging_started_at).getTime() : null, startPct: r.start_battery_pct, endPct: r.end_battery_pct,
  }
}

export const toSlot = (chargerId) => (r) => {
  const s = new Date(r.start_at), e = new Date(r.end_at)
  return { chargerId, status: 'accepted', date: localISO(s), startH: s.getHours() + s.getMinutes() / 60, hours: (e - s) / 36e5 }
}

export const toReview = (r) => ({ id: r.id, chargerId: r.charger_id, bookingId: r.booking_id, who: (r.author && r.author.full_name) || 'Driver', stars: r.stars, text: r.comment })

export function friendly(e) {
  const m = (e && e.message) || String(e)
  if ((e && e.code === '23P01') || m.includes('no_double_booking')) return 'That slot is already booked.'
  if (/Invalid login/i.test(m)) return 'Wrong email or password.'
  if (/already registered/i.test(m)) return 'An account with this email already exists. Please log in.'
  if (/not confirmed/i.test(m)) return 'Please confirm your email first, then log in.'
  if (/(start|end)_battery_pct/.test(m) && /column|schema cache/i.test(m)) return 'The database needs one more update. Run supabase/update_7.sql in the Supabase SQL Editor, then try again.'
  return m
}
