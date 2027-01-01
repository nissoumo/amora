-- OURA · Supabase-Plattform: Realtime und Storage (übersprungen, wenn der Dienst nicht vorhanden ist)
do $$ declare t text; begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'
      and c.relname not in ('integration_secrets','notification_deliveries','rate_limits','household_invitations','audit_logs') loop
      execute format('alter publication supabase_realtime add table public.%I', t);
    end loop;
  end if;
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
      ('assets','assets',false,15728640,array['image/jpeg','image/png','image/webp','image/avif','application/pdf'])
      on conflict (id) do nothing;
    -- Pfad: <household_id>/<owner_id>/<shared|private>/<datei>
    execute $p$create policy oura_lesen on storage.objects for select to authenticated using (bucket_id = 'assets'
      and (storage.foldername(name))[1] = (select app.my_household())::text
      and ((storage.foldername(name))[3] = 'shared' or (storage.foldername(name))[2] = (select auth.uid())::text))$p$;
    execute $p$create policy oura_anlegen on storage.objects for insert to authenticated with check (bucket_id = 'assets'
      and (storage.foldername(name))[1] = (select app.my_household())::text and (storage.foldername(name))[2] = (select auth.uid())::text
      and (storage.foldername(name))[3] in ('shared','private'))$p$;
    execute $p$create policy oura_loeschen on storage.objects for delete to authenticated using (bucket_id = 'assets'
      and (storage.foldername(name))[2] = (select auth.uid())::text)$p$;
  end if;
end $$;
