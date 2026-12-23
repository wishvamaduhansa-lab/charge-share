-- ChargeShare LK: update 8 (finishing early frees the charger). Run once (SQL Editor > New query > paste > Run).
-- Before: if a driver booked 2 hours and stopped after 1, the charger stayed "booked" until the 2 hours ended.
-- Now: when charging is finished, the booking is shortened to the time it actually ended, so the rest is free for others.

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
  if new.start_battery_pct is distinct from old.start_battery_pct or new.end_battery_pct is distinct from old.end_battery_pct then
    if auth.uid() is distinct from old.driver_id or old.status <> 'accepted' then
      raise exception 'Only the driver can record battery levels';
    end if;
    if new.start_battery_pct is distinct from old.start_battery_pct and old.start_battery_pct is not null then
      raise exception 'The starting battery level is already set';
    end if;
  end if;
  if new.status = old.status then return new; end if;
  if auth.uid() = host and old.status = 'pending' and new.status in ('accepted', 'declined') then return new; end if;
  if auth.uid() = old.driver_id and (
       (old.status in ('pending', 'accepted') and new.status = 'cancelled')
    or (old.status = 'accepted' and new.status = 'completed')) then
    -- finished early: the booking now ends when charging actually stopped (never earlier than 1 minute after it began)
    if new.status = 'completed' then
      new.end_at := least(old.end_at, greatest(now(), old.start_at + interval '1 minute'));
    end if;
    return new;
  end if;
  raise exception 'Not allowed to change a booking from % to %', old.status, new.status;
end $$;

-- One-time clean-up for sessions that were finished before this update:
-- shorten them to when they really ended, so their unused time is free now.
alter table public.bookings disable trigger booking_rules;
update public.bookings
set end_at = least(end_at, greatest(
      coalesce(charging_started_at + make_interval(mins => coalesce(actual_minutes, 0)), now()),
      start_at + interval '1 minute'))
where status = 'completed' and end_at > now();
alter table public.bookings enable trigger booking_rules;
