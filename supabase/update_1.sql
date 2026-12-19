-- ChargeShare LK: update 1. Run once, after schema.sql (SQL Editor > New query > paste > Run).

-- 1) Remember how long a charging session lasted
alter table public.bookings add column if not exists actual_minutes int;

-- 2) Let drivers see which time slots are already taken, without seeing who booked them
create or replace function public.booked_slots(p_charger uuid)
returns table (start_at timestamptz, end_at timestamptz)
language sql stable security definer set search_path = public as $$
  select start_at, end_at from public.bookings
  where charger_id = p_charger and status in ('accepted', 'completed') and end_at > now()
$$;
grant execute on function public.booked_slots(uuid) to authenticated;

-- 3) Same booking rules as before, now also protecting actual_minutes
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
  if new.status = old.status then return new; end if;
  if auth.uid() = host and old.status = 'pending' and new.status in ('accepted', 'declined') then return new; end if;
  if auth.uid() = old.driver_id and (
       (old.status in ('pending', 'accepted') and new.status = 'cancelled')
    or (old.status = 'accepted' and new.status = 'completed')) then return new; end if;
  raise exception 'Not allowed to change a booking from % to %', old.status, new.status;
end $$;
