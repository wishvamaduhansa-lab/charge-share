-- ChargeShare LK: update 9 (profile photos). Run once (SQL Editor > New query > paste > Run).

-- A public folder for profile photos: small images only (2 MB), one folder per person.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "anyone can view profile photos" on storage.objects for select using (bucket_id = 'avatars');
create policy "upload your own profile photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete your own profile photo" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- A profile can only point at a photo inside its own folder (not at some other website).
alter table public.profiles add constraint profiles_avatar_url_check
  check (avatar_url is null or position('/storage/v1/object/public/avatars/' || id::text || '/' in avatar_url) > 0);
