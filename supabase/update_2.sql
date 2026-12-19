-- ChargeShare LK: update 2. Run once (SQL Editor > New query > paste > Run).
-- Fixes accounts that have no profile row, and lets the app create a missing one itself.

create policy "create own profile" on public.profiles
  for insert to authenticated with check (id = auth.uid());

insert into public.profiles (id, full_name)
select id, coalesce(raw_user_meta_data->>'full_name', '') from auth.users
on conflict (id) do nothing;
