-- Re-applies the local Vault secret and the one-minute dispatch cron job after
-- `supabase db reset` wipes operational state. The Mail Garden migration re-registers
-- `lalab-release-due-letters` automatically; this only restores the HTTP dispatch worker.
--
-- Feed the secret without writing it to disk:
--   $s = <your NOTIFICATION_WORKER_SECRET value>
--   Get-Content supabase/scripts/setup-dispatch-worker.sql `
--     | docker exec -i -e PGPASSWORD=postgres supabase_db_project-lalab `
--       psql -U postgres -d postgres -v secret="$s"
\set ON_ERROR_STOP on
delete from vault.secrets where name = 'NOTIFICATION_WORKER_SECRET';
select vault.create_secret(:'secret', 'NOTIFICATION_WORKER_SECRET');

select cron.schedule(
  'lalab-dispatch-notification-jobs',
  '* * * * *',
  $$
  select net.http_post(
    url := 'http://kong:8000/functions/v1/dispatch-notification-jobs',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-lalab-worker-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'NOTIFICATION_WORKER_SECRET')
    ),
    body := '{}'::jsonb
  );
  $$
);