// Edge Function "notify": sends a push notification to the other person in a booking.
// The app calls it after a booking is requested, accepted, declined or cancelled.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import { decide } from './logic.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    // 1. who is calling? (verified here, so deploy with --no-verify-jwt)
    const asUser = createClient(url, anon, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
    const { data: { user } } = await asUser.auth.getUser()
    if (!user) return json({ error: 'Not signed in' }, 401)

    const { booking_id, event } = await req.json()
    const admin = createClient(url, service)

    // 2. is this a real, allowed notification?
    const { data: booking } = await admin.from('bookings')
      .select('id, status, driver_id, start_at, charger:chargers(name, host_id), driver:profiles(full_name)')
      .eq('id', booking_id).maybeSingle()
    const d = decide(booking as never, user.id, event)
    if (!d.ok) return json({ error: d.reason }, 403)

    // 3. never send the same notification twice
    const { error: logError } = await admin.from('push_log').insert({ booking_id, event })
    if (logError) return logError.code === '23505' ? json({ sent: 0, reason: 'already sent' }) : json({ error: logError.message }, 500)

    // 4. send to every device of that person
    webpush.setVapidDetails(`mailto:${Deno.env.get('VAPID_SUBJECT')}`, Deno.env.get('VAPID_PUBLIC_KEY')!, Deno.env.get('VAPID_PRIVATE_KEY')!)
    const { data: subs } = await admin.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', d.targetId)
    const payload = JSON.stringify({ title: d.title, body: d.body, tab: d.tab, tag: `booking-${booking_id}` })
    let sent = 0
    for (const s of subs ?? []) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 })
        sent++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await admin.from('push_subscriptions').delete().eq('id', s.id) // phone no longer accepts alerts
      }
    }
    return json({ sent })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
