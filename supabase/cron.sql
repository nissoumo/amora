-- Einmalig im Supabase SQL-Editor ausführen, NACHDEM die App erreichbar ist.
-- Hostinger beendet untätige Node-Prozesse. Der Takt kommt deshalb aus der Datenbank und weckt die App.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select vault.create_secret('https://DEINE-DOMAIN.de', 'oura_url');
select vault.create_secret('DEIN_CRON_SECRET', 'oura_cron_secret');
select cron.schedule('oura-takt', '*/5 * * * *', $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'oura_url') || '/api/cron',
    headers := jsonb_build_object('authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'oura_cron_secret')),
    timeout_milliseconds := 280000)
$$);
-- Kontrolle: select * from cron.job_run_details order by start_time desc limit 10;
