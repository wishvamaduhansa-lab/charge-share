-- ChargeShare LK: update 6 (charger "booked / available" status). Run once (SQL Editor > New query > paste > Run).

-- set when the driver taps "Start charging"
alter table public.bookings add column if not exists charging_started_at timestamptz;

-- Same booking rules as before, plus: only the driver can mark charging as started, once, on an accepted booking.
create or replace function public.enforce_booking_rules() returns trigger
language plpgsql security definer set search_path = public as $$
declare host uuid;
begin
  select host_id into host from public.chargers where id = old.charger_id;
  if new.charger_id <> old.charger_id or new.driver_id <> old.driver_id
     or new.start_at <> old.start_at or new.end_at <> old.end_at then
    raise exception 'Booking details cannot be changed';
  end if;
  if (new.actual_kwh is distinct from old.actual_kwh or new.actual_cost is distinct from old.actual_cost
      or new.actual_minutes is distinct from old.actual_minutes)
     and auth.uid() is distinct from old.driver_id then
    raise exception 'Only the driver can record the charging result';
  end if;
  if new.charging_started_at is distinct from old.charging_started_at then
    if auth.uid() is distinct from old.driver_id or old.status <> 'accepted' or old.charging_started_at is not null then
      raise exception 'Only the driver can start charging, once, on an accepted booking';
    end if;
  end if;
  if new.status = old.status then return new; end if;
  if auth.uid() = host and old.status = 'pending' and new.status in ('accepted', 'declined') then return new; end if;
  if auth.uid() = old.driver_id and (
       (old.status in ('pending', 'accepted') and new.status = 'cancelled')
    or (old.status = 'accepted' and new.status = 'completed')) then return new; end if;
  raise exception 'Not allowed to change a booking from % to %', old.status, new.status;
end $$;

-- What everyone may see: which chargers are booked and when. No names, no details.
-- Finished or cancelled bookings are not listed, so the charger shows as free again straight away.
create or replace function public.charger_busy()
returns table (charger_id uuid, start_at timestamptz, end_at timestamptz, started boolean)
language sql stable security definer set search_path = public as $$
  select charger_id, start_at, end_at, charging_started_at is not null
  from public.bookings
  where status = 'accepted' and end_at > now() and start_at < now() + interval '2 days'
$$;
revoke all on function public.charger_busy() from public, anon;
grant execute on function public.charger_busy() to authenticated;
