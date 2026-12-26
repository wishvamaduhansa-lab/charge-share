import { useState, useCallback, useEffect, useRef } from 'react'
import MapView from './components/MapView.jsx'
import ChargerCard from './components/ChargerCard.jsx'
import ChargerDetail from './components/ChargerDetail.jsx'
import AddCharger from './components/AddCharger.jsx'
import BookingSheet from './components/BookingSheet.jsx'
import BookingsView from './components/BookingsView.jsx'
import HostView from './components/HostView.jsx'
import AuthScreen from './components/AuthScreen.jsx'
import SetupScreen from './components/SetupScreen.jsx'
import ProfileView from './components/ProfileView.jsx'
import ChargingView from './components/ChargingView.jsx'
import ReviewSheet from './components/ReviewSheet.jsx'
import BatterySheet from './components/BatterySheet.jsx'
import TripPlanner from './components/TripPlanner.jsx'
import TripResults from './components/TripResults.jsx'
import NotifyPrompt from './components/NotifyPrompt.jsx'
import NearbyList from './components/NearbyList.jsx'
import * as push from './lib/push.js'
import { chime } from './lib/chime.js'
import { useBackClose, enableRootGuard } from './lib/back.js'
import Splash from './components/Splash.jsx'
import { filters } from './data/filters.js'
import { supabase } from './lib/supabase.js'
import * as api from './lib/api.js'
import { estimate, slotDate } from './lib/time.js'
import { ratingFor } from './lib/rating.js'
import { busyInfo } from './lib/busy.js'
import { chargersAlong, haversine } from './lib/route.js'
import { getMyLocation } from './lib/geo.js'
import { districts } from './data/districts.js'

// Where the map should open: the person plus the 3 nearest chargers (or every charger if we do not know where they are).
function focusFor(l, list) {
  if (!l) return list.length ? { points: list.map((c) => [c.lat, c.lng]), maxZoom: 12, n: Date.now() } : null
  const near = list.map((c) => ({ c, km: haversine([l.lat, l.lng], [c.lat, c.lng]) })).sort((a, b) => a.km - b.km).slice(0, 3).map(({ c }) => [c.lat, c.lng])
  return { points: [[l.lat, l.lng], ...near], maxZoom: l.gps ? 16 : 13, n: Date.now() }
}

export default function App() {
  return supabase ? <Main /> : <div className="app"><SetupScreen /><Splash /></div>
}

function Main() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState('')
  const [tries, setTries] = useState(0)
  const [rows, setRows] = useState({ chargers: [], priv: [], bookings: [], reviews: [], busy: [] })
  const [now, setNow] = useState(() => Date.now())
  const [slots, setSlots] = useState([])
  const [view, setView] = useState(() => { const t = new URLSearchParams(window.location.search).get('tab'); return t === 'bookings' || t === 'host' ? t : 'map' })
  const seen = useRef(null)
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [adding, setAdding] = useState(false)
  const [booking, setBooking] = useState(false)
  const [chargingId, setChargingId] = useState(null)
  const [startFor, setStartFor] = useState(null)
  const [rateId, setRateId] = useState(null)
  const [locate, setLocate] = useState(0)
  const [toast, setToast] = useState('')
  const [toastTab, setToastTab] = useState('')
  const toastTimer = useRef(null)
  const [planner, setPlanner] = useState(false)
  const [trip, setTrip] = useState(null)
  const [tripKm, setTripKm] = useState(5)
  const [carOnly, setCarOnly] = useState(true)
  const [mode, setMode] = useState('list') // after login the first screen is the Near you list
  const [loc, setLoc] = useState(null)
  const [focus, setFocus] = useState(null)
  const [locError, setLocError] = useState('')
  const [locBusy, setLocBusy] = useState(false)

  const say = useCallback((m, tab) => {
    clearTimeout(toastTimer.current)
    setToast(m); setToastTab(tab || '')
    toastTimer.current = setTimeout(() => setToast(''), tab ? 7000 : 3000)
  }, [])
  const userId = session ? session.user.id : null

  // ---- login session
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  // ---- load data
  const refresh = useCallback(async () => {
    try {
      const [chargers, priv, bookings, reviews, busy] = await Promise.all([api.listChargers(), api.listPrivate(), api.listBookings(), api.listReviews(), api.listBusy()])
      setRows({ chargers, priv, bookings, reviews, busy })
    } catch (e) { say(api.friendly(e)) }
  }, [say])

  useEffect(() => {
    if (!userId) { setProfile(null); setRows({ chargers: [], priv: [], bookings: [], reviews: [], busy: [] }); return undefined }
    seen.current = null
    setProfileError('')
    ;(async () => {
      try {
        let p
        try { p = await api.getProfile(userId) } catch (e) {
          if (e.code !== 'PGRST116') throw e // no profile row yet: create it
          await api.createProfile(userId, (session.user.user_metadata && session.user.user_metadata.full_name) || '')
          p = await api.getProfile(userId)
        }
        setProfile(p)
      } catch (e) { setProfileError(api.friendly(e)) }
    })()
    refresh()
    const t = setInterval(refresh, 15000) // new requests and booked / free changes appear without reloading
    const tick = setInterval(() => setNow(Date.now()), 30000) // a booking that has run out turns free by itself
    const onShow = () => { if (!document.hidden) refresh() }
    document.addEventListener('visibilitychange', onShow)
    return () => { clearInterval(t); clearInterval(tick); document.removeEventListener('visibilitychange', onShow) }
  }, [userId, refresh, say, tries]) // eslint-disable-line
  useEffect(() => { if (userId) refresh() }, [view]) // eslint-disable-line

  // a tapped notification asks the open app to switch tab
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined
    const h = (e) => { if (e.data && (e.data.tab === 'bookings' || e.data.tab === 'host')) setView(e.data.tab) }
    navigator.serviceWorker.addEventListener('message', h)
    return () => navigator.serviceWorker.removeEventListener('message', h)
  }, [])
  // keep this phone's notification subscription tied to whoever is signed in
  useEffect(() => { if (userId && push.pushSupported() && push.permission() === 'granted') push.syncSubscription().catch(() => {}) }, [userId])

  // ---- shapes for the screens
  const privById = Object.fromEntries(rows.priv.map((p) => [p.charger_id, p]))
  const reviews = rows.reviews.map(api.toReview)
  const reviewed = new Set(rows.reviews.map((r) => r.booking_id))
  const chargers = rows.chargers.map((r) => api.toCharger(r, userId, privById[r.id]))
  const all = chargers.map((c) => ({ ...c, ...ratingFor(c, reviews), ...busyInfo(c, rows.busy, now) }))
  const mine = chargers.filter((c) => c.mine)
  const bookings = rows.bookings.map((r) => api.toBooking(r, userId, reviewed))
  const visible = all.filter(filters.find((f) => f.id === filter).test)
  const selected = visible.find((c) => c.id === selectedId)
  const detail = all.find((c) => c.id === detailId)
  const charging = bookings.find((b) => b.id === chargingId)
  const rating = bookings.find((b) => b.id === rateId)
  const user = profile && { name: profile.full_name, avatar: profile.avatar_url, email: session.user.email, car: { model: profile.car_model, connector: profile.car_connector, batteryKwh: Number(profile.car_battery_kwh) } }

  const carConn = user && user.car && user.car.connector

  // ---- the phone's Back button: close the top layer first
  useBackClose(view !== 'map', () => setView('map'))
  useBackClose(view === 'map' && mode === 'map', () => setMode('list'))
  useBackClose(view === 'map' && mode === 'map' && !trip && !!selected, () => setSelectedId(null))
  useBackClose(!!trip, () => setTrip(null))
  useEffect(() => { // installed Android app: first Back on the main screen warns, the second exits
    if (!userId || !push.isStandalone() || !/android/i.test(navigator.userAgent)) return undefined
    return enableRootGuard(() => say('Press back again to exit'))
  }, [userId, say])
  const tripList = trip ? chargersAlong(all.filter((c) => !carOnly || !carConn || c.connectors.includes(carConn)), trip.points, tripKm) : []
  const mapChargers = trip ? tripList.map((t) => t.charger) : visible

  // in-app alert while the app is open (the 20 second refresh finds new activity)
  useEffect(() => {
    const now = Object.fromEntries(bookings.map((b) => [b.id, b.status]))
    if (seen.current) {
      bookings.forEach((b) => {
        const was = seen.current[b.id]
        if (b.chargerMine && b.driver !== 'You' && b.status === 'pending' && was === undefined) { chime(); say(`New booking request from ${b.driver}`, 'host') }
        if (b.driver === 'You' && was && was !== b.status && (b.status === 'accepted' || b.status === 'declined')) { chime(); say(`${b.chargerName}: your booking was ${b.status}`, 'bookings') }
      })
    }
    seen.current = now
  }, [rows.bookings]) // eslint-disable-line

  // ---- where is the person? (for the Near you list)
  const findMe = useCallback(async () => {
    setLocBusy(true); setLocError('')
    try { const p = await getMyLocation(); setLoc({ lat: p.lat, lng: p.lng, label: 'you', gps: true }) } catch { setLocError('Could not get your location. Allow location access, or choose a district below.') }
    setLocBusy(false)
  }, [])
  useEffect(() => { if (userId) findMe() }, [userId, findMe])
  const pickDistrict = (name) => { const d = districts.find((x) => x.name === name); if (d) { setLoc({ lat: d.lat, lng: d.lng, label: d.name, gps: false }); setLocError('') } }

  const goMap = () => { setMode('map'); const f = focusFor(loc, visible); if (f) setFocus(f) }
  useEffect(() => { if (loc && mode === 'map' && !trip && view === 'map') setFocus(focusFor(loc, visible)) }, [loc]) // eslint-disable-line

  // ---- actions
  const act = async (fn, ok) => {
    try { await fn(); if (ok) say(ok); await refresh(); return true } catch (e) { say(api.friendly(e)); return false }
  }
  const login = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? { error: api.friendly(error) } : {}
  }
  const signup = async (name, email, password) => {
    const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } })
    if (error) return { error: api.friendly(error) }
    return data.session ? {} : { info: 'Account created. Check your email to confirm it, then log in.' }
  }
  const logout = async () => { await supabase.auth.signOut(); setView('map'); setSelectedId(null) }
  const saveAvatar = async (blob) => {
    try { await api.saveAvatar(userId, blob); setProfile(await api.getProfile(userId)); refresh(); return null } catch (e) { return /bucket not found|not found/i.test(e.message || '') ? 'The database needs one more update. Run supabase/update_9.sql in the Supabase SQL Editor, then try again.' : api.friendly(e) }
  }
  const saveProfile = async (u) => {
    try { await api.saveProfile(userId, u); setProfile(await api.getProfile(userId)); return null } catch (e) { return api.friendly(e) }
  }
  const add = (p) => act(async () => {
    const r = await api.addCharger(userId, p)
    setFilter('all'); setAdding(false); setView('map'); setMode('map'); setSelectedId(r.id)
    say(r.photoFailed ? 'Charger saved, but the photos could not be uploaded.' : 'Charger saved. It is on the map now.')
  })
  const remove = (id) => act(async () => { await api.deleteCharger(id, (chargers.find((c) => c.id === id) || {}).photos); setDetailId(null); setSelectedId(null) }, 'Charger removed.')
  const openBooking = async () => { setSlots((await api.bookedSlots(detail.id)).map(api.toSlot(detail.id))); setBooking(true) }
  const request = ({ day, startH, hours }) => act(async () => {
    const start = slotDate(day, startH)
    const e = estimate(detail, hours)
    const newId = await api.createBooking({ charger_id: detail.id, driver_id: userId, start_at: start.toISOString(), end_at: new Date(start.getTime() + hours * 36e5).toISOString(), est_kwh: e.kwh, est_cost: e.cost })
    push.notifyBooking(newId, 'requested')
    setBooking(false); setDetailId(null); setView('bookings')
  }, 'Request sent to the host.')
  const decide = (id, status) => act(async () => { await api.setBookingStatus(id, status); push.notifyBooking(id, status) }, status === 'accepted' ? 'Booking accepted.' : 'Booking declined.')
  const cancel = (id) => act(async () => { await api.setBookingStatus(id, 'cancelled'); push.notifyBooking(id, 'cancelled') }, 'Booking cancelled.')
  // Start: ask for the battery level first. If it was already started (older sessions) we only add the level.
  const startCharging = (id) => {
    const b = bookings.find((x) => x.id === id)
    if (b && b.startPct == null) setStartFor(id); else setChargingId(id)
  }
  const confirmStart = async (pct) => {
    const b = bookings.find((x) => x.id === startFor)
    const ok = await act(async () => { await api.markStarted(startFor, pct, !!(b && b.startedAt)) })
    if (ok) { setChargingId(startFor); setStartFor(null) }
  }
  const stopCharging = (r) => act(async () => { const id = chargingId; await api.finishBooking(id, r); setChargingId(null); setRateId(id) })
  const submitReview = ({ stars, text }) => act(async () => {
    await api.addReview({ booking_id: rating.id, charger_id: rating.chargerId, author_id: userId, stars, comment: text })
    setRateId(null)
  }, 'Thanks for your review.')

  const body = !ready ? null : !session ? <AuthScreen onLogin={login} onSignup={signup} /> : !user ? (
    <div className="auth">
      {profileError ? (
        <>
          <h1>Could not load your profile</h1>
          <div className="err">{profileError}</div>
          <div className="notice">If this keeps happening, run supabase/update_2.sql in the Supabase SQL Editor, then try again.</div>
          <button className="btn" onClick={() => setTries((n) => n + 1)}>Try again</button>
          <button className="ghost full" onClick={logout}>Log out</button>
        </>
      ) : <div className="muted">Loading your profile...</div>}
    </div>
  ) : (
    <>
      <MapView chargers={mapChargers} selectedId={selectedId} onSelect={(id) => (trip ? setDetailId(id) : setSelectedId((cur) => (cur === id ? null : id)))} onMapClick={() => setSelectedId(null)} locateSignal={locate} onLocateError={say} route={trip ? trip.points : null} focus={focus} userLoc={loc} />
      <div className="top">
        <div className="search"><span>{trip ? `Route · ${tripList.length} chargers` : `ChargeShare LK · ${visible.length} chargers`}</span><span className="btns"><button className="tripbtn alt" onClick={() => { setTrip(null); setMode('list') }}>List</button><button className="tripbtn" onClick={() => setPlanner(true)}>{trip ? 'Change' : 'Plan trip'}</button></span></div>
        {!trip && <div className="chips">
          {filters.map((f) => (
            <button key={f.id} className={'chip' + (filter === f.id ? ' on' : '')} onClick={() => { setFilter(f.id); setSelectedId(null) }}>{f.label}</button>
          ))}
        </div>}
      </div>
      {!trip && <button className="locate" onClick={() => setLocate((n) => n + 1)}>My location</button>}
      {!selected && !trip && <button className="addfab" onClick={() => setAdding(true)}>+ Add my charger</button>}
      {selected && !trip && <ChargerCard charger={selected} onDetails={() => setDetailId(selected.id)} onClose={() => setSelectedId(null)} />}

      {view === 'map' && mode === 'list' && !trip && <NearbyList chargers={visible} loc={loc} locError={locError} locBusy={locBusy} onUseMyLocation={findMe} onPickDistrict={pickDistrict} onOpen={setDetailId} onMap={goMap} onPlan={() => setPlanner(true)} onAdd={() => setAdding(true)} filters={filters} filter={filter} onFilter={setFilter} />}
      {trip && view === 'map' && <TripResults trip={trip} list={tripList} radius={tripKm} onRadius={setTripKm} carOnly={carOnly} carConnector={carConn} onCarOnly={setCarOnly} onOpen={setDetailId} onClear={() => setTrip(null)} />}
      {view === 'bookings' && <BookingsView bookings={bookings} chargers={all} onCancel={cancel} onStart={startCharging} onRate={setRateId} />}
      {view === 'host' && <HostView myChargers={mine} bookings={bookings} onDecide={decide} onRemove={remove} onAdd={() => setAdding(true)} />}
      {view === 'profile' && <ProfileView user={user} stats={{ bookings: bookings.filter((b) => b.driver === 'You').length, chargers: mine.length, reviews: reviews.filter((r) => r.who === user.name).length }} onSave={saveProfile} onAvatar={saveAvatar} onLogout={logout} onMessage={say} />}

      <nav className="nav">
        {[['map', 'Explore', 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zm0-8.5a3 3 0 1 1 0-6 3 3 0 0 1 0 6z'], ['bookings', 'Bookings', 'M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'], ['host', 'Host', 'M13 2 4 14h6l-1 8 9-12h-6z'], ['profile', 'Profile', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0']].map(([id, label, d]) => (
          <button key={id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>{label}
          </button>
        ))}
      </nav>

      {detail && <ChargerDetail charger={detail} reviewList={reviews.filter((r) => r.chargerId === detail.id)} onBack={() => setDetailId(null)} onRequest={() => (detail.kind === 'home' ? openBooking() : say('Public chargers are pay-at-the-charger. Directions are coming later.'))} onRemove={() => remove(detail.id)} />}
      {booking && detail && <BookingSheet charger={detail} bookings={slots} onSubmit={request} onClose={() => setBooking(false)} />}
      {planner && <TripPlanner onClose={() => setPlanner(false)} onRoute={(t) => { setTrip(t); setPlanner(false); setView('map'); setMode('map'); setSelectedId(null) }} onClear={trip ? () => { setTrip(null); setPlanner(false) } : null} />}
      {adding && <AddCharger onSave={add} onCancel={() => setAdding(false)} />}
      {charging && charging.startedAt && charging.startPct != null && <ChargingView booking={charging} onClose={() => setChargingId(null)} charger={all.find((c) => c.id === charging.chargerId) || { name: charging.chargerName, area: charging.area, connectors: ['Type 2'], powerKw: 7.4, price: 95 }} user={user} onStop={stopCharging} />}
      {startFor && <BatterySheet title="Start charging" text="What is your car's battery level right now? Check the car's dashboard or app." min={0} confirm="Start charging" onSubmit={confirmStart} onClose={() => setStartFor(null)} />}
      <NotifyPrompt onMessage={say} />
      {rating && <ReviewSheet booking={rating} onSubmit={submitReview} onClose={() => setRateId(null)} />}
    </>
  )

  return (
    <div className={'app' + (selected && !trip ? ' hascard' : '')}>
      {body}
      {toast && <div className="toast" role="status" style={toastTab ? { cursor: 'pointer' } : undefined} onClick={() => { if (toastTab) setView(toastTab); setToast('') }}>{toast}</div>}
      <Splash />
    </div>
  )
}
