-- ChargeShare LK database schema for Supabase (Postgres)
-- Run this once: Supabase dashboard > SQL Editor > New query > paste > Run.

create extension if not exists btree_gist;

-- ---------------------------------------------------------------- profiles
-- One row per signed-up user. The phone number stays in Supabase Auth, so it is never exposed here.
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text not null default '',
  avatar_url    text,
  car_model     text not null default '',
  car_connector text not null default 'Type 2' check (car_connector in ('Type 2', 'CCS2', 'CHAdeMO')),
  car_battery_kwh numeric not null default 40 check (car_battery_kwh > 0),
  created_at    timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- chargers
-- Public information only. host_id is null for public (company) chargers.
create table public.chargers (
  id             uuid primary key default gen_random_uuid(),
  host_id        uuid references public.profiles(id) on delete cascade,
  kind           text not null check (kind in ('home', 'public')),
  name           text not null,
  area           text not null,
  lat            double precision not null,   -- approximate, never the exact home
  lng            double precision not null,
  connectors     text[] not null check (connectors <@ array['Type 2', 'CCS2', 'CHAdeMO'] and cardinality(connectors) > 0),
  power_kw       numeric not null check (power_kw > 0),
  price_per_kwh  numeric not null check (price_per_kwh > 0),
  open_24h       boolean not null default false,
  available_from time,
  available_to   time,
  house_rules    text[] not null default '{}',
  photo_urls     text[] not null default '{}',
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  check (kind = 'public' or host_id is not null)
);
create index chargers_area_idx on public.chargers (area);

-- Private details: exact address and gate notes. Only the host, and drivers with an accepted booking, can read these.
create table public.charger_private (
  charger_id    uuid primary key references public.chargers(id) on delete cascade,
  exact_address text not null default '',
  access_notes  text not null default ''
);

-- ---------------------------------------------------------------- bookings
create table public.bookings (
  id          uuid primary key default gen_random_uuid(),
  charger_id  uuid not null references public.chargers(id) on delete cascade,
  driver_id   uuid not null references public.profiles(id) on delete cascade,
  start_at    timestamptz not null,
  end_at      timestamptz not null,
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'cancelled', 'completed')),
  est_kwh     numeric,
  est_cost    numeric,
  actual_kwh  numeric,
  actual_cost numeric,
  created_at  timestamptz not null default now(),
  check (end_at > start_at),
  -- Two accepted bookings can never overlap on the same charger.
  constraint no_double_booking exclude using gist (
    charger_id with =, tstzrange(start_at, end_at) with &&
  ) where (status in ('accepted', 'completed'))
);
create index bookings_driver_idx on public.bookings (driver_id);
create index bookings_charger_idx on public.bookings (charger_id);

-- Only allow sensible status changes, and never changes to who/what/when.
create function public.enforce_booking_rules() returns trigger
language plpgsql security definer set search_path = public as $$
declare host uuid;
begin
  select host_id into host from public.chargers where id = old.charger_id;
  if new.charger_id <> old.charger_id or new.driver_id <> old.driver_id
     or new.start_at <> old.start_at or new.end_at <> old.end_at then
    raise exception 'Booking details cannot be changed';
  end if;
  if (new.actual_kwh is distinct from old.actual_kwh or new.actual_cost is distinct from old.actual_cost)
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

create trigger booking_rules before update on public.bookings
for each row execute function public.enforce_booking_rules();

-- ---------------------------------------------------------------- reviews
create table public.reviews (
  id         uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings(id) on delete cascade,
  charger_id uuid not null references public.chargers(id) on delete cascade,
  author_id  uuid not null references public.profiles(id) on delete cascade,
  stars      int not null check (stars between 1 and 5),
  comment    text not null default '',
  created_at timestamptz not null default now()
);
create index reviews_charger_idx on public.reviews (charger_id);

create view public.charger_ratings with (security_invoker = true) as
  select charger_id, round(avg(stars)::numeric, 1) as avg_stars, count(*) as review_count
  from public.reviews group by charger_id;

-- ---------------------------------------------------------------- row level security
alter table public.profiles        enable row level security;
alter table public.chargers        enable row level security;
alter table public.charger_private enable row level security;
alter table public.bookings        enable row level security;
alter table public.reviews         enable row level security;

-- profiles: signed-in users can see names and cars; you can only edit your own
create policy "profiles readable by signed-in users" on public.profiles for select to authenticated using (true);
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- chargers: anyone can browse active chargers; hosts manage their own
create policy "anyone can view active chargers" on public.chargers for select using (is_active or host_id = auth.uid());
create policy "hosts add chargers" on public.chargers for insert to authenticated with check (host_id = auth.uid() and kind = 'home');
create policy "hosts edit own chargers" on public.chargers for update to authenticated using (host_id = auth.uid()) with check (host_id = auth.uid());
create policy "hosts delete own chargers" on public.chargers for delete to authenticated using (host_id = auth.uid());

-- private details: host always, drivers only once a booking is accepted
create policy "host reads private details" on public.charger_private for select to authenticated
  using (exists (select 1 from public.chargers c where c.id = charger_id and c.host_id = auth.uid()));
create policy "driver reads after acceptance" on public.charger_private for select to authenticated
  using (exists (select 1 from public.bookings b where b.charger_id = charger_private.charger_id
                 and b.driver_id = auth.uid() and b.status in ('accepted', 'completed')));
create policy "host adds private details" on public.charger_private for insert to authenticated
  with check (exists (select 1 from public.chargers c where c.id = charger_id and c.host_id = auth.uid()));
create policy "host edits private details" on public.charger_private for update to authenticated
  using (exists (select 1 from public.chargers c where c.id = charger_id and c.host_id = auth.uid()));
create policy "host deletes private details" on public.charger_private for delete to authenticated
  using (exists (select 1 from public.chargers c where c.id = charger_id and c.host_id = auth.uid()));

-- bookings: drivers see their own, hosts see requests for their chargers
create policy "see own or hosted bookings" on public.bookings for select to authenticated
  using (driver_id = auth.uid() or exists (select 1 from public.chargers c where c.id = charger_id and c.host_id = auth.uid()));
create policy "drivers request bookings" on public.bookings for insert to authenticated
  with check (driver_id = auth.uid() and status = 'pending'
              and not exists (select 1 from public.chargers c where c.id = charger_id and c.host_id = auth.uid()));
create policy "driver or host updates booking" on public.bookings for update to authenticated
  using (driver_id = auth.uid() or exists (select 1 from public.chargers c where c.id = charger_id and c.host_id = auth.uid()));

-- reviews: everyone can read; only the driver of a completed booking can write one
create policy "anyone can read reviews" on public.reviews for select using (true);
create policy "driver reviews completed booking" on public.reviews for insert to authenticated
  with check (author_id = auth.uid() and exists (
    select 1 from public.bookings b where b.id = booking_id and b.driver_id = auth.uid()
      and b.status = 'completed' and b.charger_id = reviews.charger_id));

-- ---------------------------------------------------------------- photo storage
insert into storage.buckets (id, name, public) values ('charger-photos', 'charger-photos', true) on conflict do nothing;
create policy "anyone can view charger photos" on storage.objects for select using (bucket_id = 'charger-photos');
create policy "upload to your own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'charger-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete your own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'charger-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------- starter data: public chargers
insert into public.chargers (kind, name, area, lat, lng, connectors, power_kw, price_per_kwh, open_24h, house_rules) values
  ('public', 'Battaramulla Fast Hub',    'Battaramulla',  6.9000, 79.9180, array['CCS2','CHAdeMO'], 60, 140, true, array['Pay at the charger']),
  ('public', 'Mount Lavinia Station',    'Mount Lavinia', 6.8387, 79.8636, array['CCS2'],           50, 135, true, array['Pay at the charger']),
  ('public', 'Kurunegala Rest Stop',     'Kurunegala',    7.4863, 80.3647, array['CCS2','CHAdeMO'], 50, 130, true, array['Pay at the charger']);
