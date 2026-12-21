alter table public.site_settings drop constraint public_settings_keys;
alter table public.site_settings add constraint public_settings_keys check (
  data - array['email','phone','address','capacity','prices','blockedDates','availabilityPublished','coordinates','instagram','facebook','content'] = '{}'::jsonb
);
alter table public.site_settings add constraint valid_social_links check (
  (not (data ? 'instagram') or data->>'instagram' = '' or data->>'instagram' ~ '^https://(www\.)?instagram\.com/') and
  (not (data ? 'facebook') or data->>'facebook' = '' or data->>'facebook' ~ '^https://(www\.)?facebook\.com/')
);
alter table public.site_settings add constraint valid_editable_content check (
  not (data ? 'content') or (
    jsonb_typeof(data->'content') = 'object' and
    (data->'content') - array['fr','en','nl'] = '{}'::jsonb
  )
);
