-- ChargeShare LK: update 5 (notifications). Run once (SQL Editor > New query > paste > Run).

-- Each phone or browser that agreed to notifications.
-- No one can read this table directly. The app uses the two functions below, and the server uses the service role.
create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;

-- Remembers which notifications were already sent, so nobody can trigger the same one twice.
create table public.push_log (
  booking_id uuid not null references public.bookings(id) on delete cascade,
  event      text not null,
  sent_at    timestamptz not null default now(),
  primary key (booking_id, event)
);
alter table public.push_log enable row level security;

grant all on public.push_subscriptions, public.push_log to service_role;

-- Save this device for the signed-in person. If the device was used by someone else before, it moves to the new person.
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth) values (auth.uid(), p_endpoint, p_p256dh, p_auth);
end $$;

create function public.remove_push_subscription(p_endpoint text) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
end $$;

revoke all on function public.save_push_subscription(text, text, text) from public, anon;
revoke all on function public.remove_push_subscription(text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
grant execute on function public.remove_push_subscription(text) to authenticated;
