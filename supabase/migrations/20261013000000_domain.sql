-- Données publiques, demandes privées et calendrier partagé.
create extension if not exists btree_gist with schema extensions;

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admin_users enable row level security;
create policy own_admin_membership on public.admin_users for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.admin_users where user_id = (select auth.uid())); $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now(),
  constraint public_settings_keys check (data - array['email','phone','address','capacity','prices','blockedDates','availabilityPublished','coordinates'] = '{}'::jsonb),
  constraint valid_capacity check ((data->>'capacity')::int between 1 and 15)
);
insert into public.site_settings (id,data) values (1,'{"email":"","phone":"","address":"Saint-Cirgues, Lot, France","capacity":15,"prices":{"low":null,"mid":null,"high":null},"blockedDates":[],"availabilityPublished":false,"coordinates":null}');
alter table public.site_settings enable row level security;
create policy public_settings_read on public.site_settings for select to anon, authenticated using (true);
create policy admin_settings_update on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
grant update(data) on public.site_settings to authenticated;

create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  request_token uuid unique,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  email text not null check (char_length(email) <= 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  phone text not null default '' check (char_length(phone) <= 40),
  arrival date,
  departure date,
  guests integer not null default 1 check (guests between 1 and 15),
  message text not null default '' check (char_length(message) <= 3000),
  language text not null default 'fr' check (language in ('fr','en','nl')),
  status text not null default 'new' check (status in ('new','replied','confirmed','declined','cancelled')),
  quote numeric(10,2) check (quote between 0 and 100000),
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint complete_stay_dates check ((arrival is null and departure is null) or (arrival is not null and departure is not null and departure > arrival and departure-arrival <= 365)),
  constraint confirmed_requires_dates check (status <> 'confirmed' or (arrival is not null and departure is not null))
);
create index enquiries_created on public.enquiries(created_at desc);
create index enquiries_email on public.enquiries(lower(email),created_at);
alter table public.enquiries enable row level security;
create policy admin_enquiries_read on public.enquiries for select to authenticated using (public.is_admin());
create policy admin_enquiries_insert on public.enquiries for insert to authenticated with check (public.is_admin() and status = 'new');
create policy admin_enquiries_delete on public.enquiries for delete to authenticated using (public.is_admin());
revoke all on public.enquiries from anon, authenticated;
grant select,delete on public.enquiries to authenticated;
grant insert(name,email,phone,arrival,departure,guests,message,language,status,quote,notes) on public.enquiries to authenticated;
-- Les modifications de statut passent exclusivement par la transaction update_enquiry.

create table public.booking_blocks (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid unique references public.enquiries(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason text not null default '' check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  constraint valid_block_dates check (end_date > start_date and end_date-start_date <= 365),
  constraint no_overlapping_stays exclude using gist (daterange(start_date,end_date,'[)') with &&)
);
alter table public.booking_blocks enable row level security;
create policy admin_blocks_read on public.booking_blocks for select to authenticated using (public.is_admin());
create policy admin_manual_blocks_insert on public.booking_blocks for insert to authenticated with check (public.is_admin() and enquiry_id is null);
create policy admin_manual_blocks_delete on public.booking_blocks for delete to authenticated using (public.is_admin() and enquiry_id is null);
revoke all on public.booking_blocks from anon, authenticated;
grant select,delete on public.booking_blocks to authenticated;
grant insert(start_date,end_date,reason) on public.booking_blocks to authenticated;
-- Vue volontairement limitée aux dates : aucun nom, motif ou identifiant de demande.
create view public.availability as select id,start_date,end_date from public.booking_blocks;
revoke all on public.availability from public,anon,authenticated;
grant select on public.availability to anon,authenticated;

create function public.submit_enquiry(
  guest_name text, guest_email text, guest_phone text, check_in date, check_out date,
  guest_count integer, guest_message text, guest_language text, website text, request_id uuid
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(website,'') <> '' then return; end if;
  if request_id is null then raise exception 'Missing request identifier'; end if;
  if check_in is not null and check_in < current_date then raise exception 'Arrival must be in the future'; end if;
  if guest_count > coalesce((select (data->>'capacity')::int from public.site_settings where id=1),15) then raise exception 'Capacity exceeded'; end if;
  if exists(select 1 from public.booking_blocks where daterange(start_date,end_date,'[)') && daterange(check_in,check_out,'[)')) and check_in is not null then raise exception 'Selected dates unavailable'; end if;
  -- Verrou par adresse pour rendre la limite cohérente lors de requêtes simultanées.
  perform pg_advisory_xact_lock(hashtextextended(lower(btrim(guest_email)),0));
  if exists(select 1 from public.enquiries where request_token=request_id) then return; end if;
  if (select count(*) from public.enquiries where lower(email)=lower(btrim(guest_email)) and created_at>now()-interval '1 hour') >= 3 then raise exception 'Please try again later'; end if;
  insert into public.enquiries(request_token,name,email,phone,arrival,departure,guests,message,language)
  values(request_id,btrim(guest_name),lower(btrim(guest_email)),coalesce(guest_phone,''),check_in,check_out,guest_count,coalesce(guest_message,''),guest_language);
end; $$;
revoke all on function public.submit_enquiry(text,text,text,date,date,integer,text,text,text,uuid) from public;
grant execute on function public.submit_enquiry(text,text,text,date,date,integer,text,text,text,uuid) to anon,authenticated;

create function public.update_enquiry(enquiry_id uuid,new_status text,new_quote numeric,new_notes text)
returns void language plpgsql security definer set search_path = '' as $$
declare stay public.enquiries;
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  select * into strict stay from public.enquiries where id=enquiry_id for update;
  update public.enquiries set status=new_status,quote=new_quote,notes=coalesce(new_notes,''),updated_at=now() where id=enquiry_id;
  delete from public.booking_blocks b where b.enquiry_id=stay.id;
  if new_status='confirmed' then
    insert into public.booking_blocks(enquiry_id,start_date,end_date,reason) values(stay.id,stay.arrival,stay.departure,'Séjour confirmé');
  end if;
  -- Toute collision annule également la modification du statut.
end; $$;
revoke all on function public.update_enquiry(uuid,text,numeric,text) from public;
grant execute on function public.update_enquiry(uuid,text,numeric,text) to authenticated;

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  category text not null check (category in ('manor','pool','bedroom','living','bathroom','games','village')),
  url text not null check (url ~ '^https?://'),
  storage_path text not null unique,
  position integer not null default 0 check (position >= 0),
  published boolean not null default false,
  illustrative boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.photos enable row level security;
create policy public_photos_read on public.photos for select to anon,authenticated using (published or public.is_admin());
create policy admin_photos_write on public.photos for all to authenticated using(public.is_admin()) with check(public.is_admin());
revoke all on public.photos from anon,authenticated;
grant select on public.photos to anon,authenticated;
grant insert,update,delete on public.photos to authenticated;

create function public.reorder_photos(photo_ids uuid[]) returns void language plpgsql security definer set search_path='' as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
  if cardinality(photo_ids) <> (select count(*) from public.photos) or cardinality(photo_ids) <> (select count(distinct id) from unnest(photo_ids) as id) then raise exception 'Photo list changed, reload and retry'; end if;
  update public.photos p set position=s.ordinality-1 from unnest(photo_ids) with ordinality as s(id,ordinality) where p.id=s.id;
end; $$;
revoke all on function public.reorder_photos(uuid[]) from public;
grant execute on function public.reorder_photos(uuid[]) to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('domain-photos','domain-photos',true,8388608,array['image/jpeg','image/png','image/webp']);
create policy admin_photos_storage_insert on storage.objects for insert to authenticated with check(bucket_id='domain-photos' and public.is_admin());
create policy admin_photos_storage_read on storage.objects for select to authenticated using(bucket_id='domain-photos' and public.is_admin());
create policy admin_photos_storage_update on storage.objects for update to authenticated using(bucket_id='domain-photos' and public.is_admin()) with check(bucket_id='domain-photos' and public.is_admin());
create policy admin_photos_storage_delete on storage.objects for delete to authenticated using(bucket_id='domain-photos' and public.is_admin());
