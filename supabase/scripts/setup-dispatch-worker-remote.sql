-- One-time remote Supabase setup for the notification dispatch worker.
-- Creates the Vault secret, enables pg_net, and schedules the one-minute
-- authenticated POST to the deployed dispatch-notification-jobs function.
--
-- Prerequisites:
--   supabase db push
--   supabase functions deploy dispatch-notification-jobs --no-verify-jwt
--   supabase secrets set NOTIFICATION_WORKER_SECRET=<same-secret-value>
--
-- Feed the secret and project ref without writing them to disk:
--   $s = <your NOTIFICATION_WORKER_SECRET value>
--   $ref = "your-project-ref"
--   Get-Content supabase/scripts/setup-dispatch-worker-remote.sql `
--     | psql "postgresql://postgres:[PASSWORD]@db.$ref.supabase.co:5432/postgres" `
--       -v secret="$s" -v project_ref="$ref"
\set ON_ERROR_STOP on
create extension if not exists pg_net;

delete from vault.secrets where name = 'NOTIFICATION_WORKER_SECRET';
select vault.create_secret(:'secret', 'NOTIFICATION_WORKER_SECRET');

select cron.schedule(
  'lalab-dispatch-notification-jobs',
  '* * * * *',
  format(
    $cmd$
    select net.http_post(
      url := 'https://%s.functions.supabase.co/functions/v1/dispatch-notification-jobs',
      headers := jsonb_build_object(
        'content-type', 'application/json',
        'x-lalab-worker-secret',
        (select decrypted_secret from vault.decrypted_secrets where name = 'NOTIFICATION_WORKER_SECRET')
      ),
      body := '{}'::jsonb
    );
    $cmd$,
    :'project_ref'
  )
);