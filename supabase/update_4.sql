-- ChargeShare LK: update 4. Run once (SQL Editor > New query > paste > Run).
-- Adds a district to each charger, and sets limits for charger photos.

alter table public.chargers add column if not exists district text;

-- at most 3 photos per charger
alter table public.chargers add constraint chargers_max_3_photos check (cardinality(photo_urls) <= 3);

-- photos must be small images (3 MB max, JPEG / PNG / WebP)
update storage.buckets
set file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'charger-photos';
