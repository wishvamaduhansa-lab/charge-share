-- ChargeShare LK: update 3. Run once (SQL Editor > New query > paste > Run).
-- Fixes "permission denied": newer Supabase projects do not give the app's roles access to new tables automatically.
-- This only opens the tables up to the app. The row level security rules from schema.sql still decide who sees what.

grant usage on schema public to anon, authenticated;

-- anyone can browse chargers and read reviews
grant select on public.chargers, public.reviews, public.charger_ratings to anon, authenticated;

-- signed-in users only
grant select, insert, update on public.profiles to authenticated;
grant insert, update, delete on public.chargers to authenticated;
grant select, insert, update, delete on public.charger_private to authenticated;
grant select, insert, update on public.bookings to authenticated;
grant insert on public.reviews to authenticated;

grant execute on function public.booked_slots(uuid) to authenticated;
