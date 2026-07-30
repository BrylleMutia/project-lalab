-- The Mail Garden notification dispatch worker runs as the service_role Edge Function
-- admin client with no user JWT, bypassing RLS to claim and deliver queued jobs.
-- Earlier migrations granted DML only to authenticated, which the worker cannot use,
-- so the queue and recipient push-token tables need explicit service_role grants.
grant select, update on public.notification_jobs to service_role;
grant select on public.device_push_tokens to service_role;