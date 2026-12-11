-- ============================================================================
-- Pristine Fashion Closet — 5-Minute Expired Hold Cleanup via Supabase pg_cron
-- Calls POST https://<YOUR_LIVE_DOMAIN>/api/cron/release-holds every 5 minutes
-- with `Authorization: Bearer <CRON_SECRET>` stored safely in Supabase Vault.
--
-- HOW TO RUN:
--   1. Deploy the app to your live HTTPS domain and set CRON_SECRET there.
--   2. Open Supabase Dashboard -> SQL Editor -> New Query.
--   3. Replace <YOUR_LIVE_URL> (e.g. https://pristinefashioncloset.com) and
--      <YOUR_CRON_SECRET> below with your real CRON_SECRET, then click Run.
-- ============================================================================

-- 1. Enable scheduling and outbound HTTP extensions
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- 2. Store URL and Bearer token inside Supabase Vault (never exposed in cron.job SQL)
DELETE FROM vault.secrets WHERE name IN ('pristine_cron_url', 'pristine_cron_secret');
SELECT vault.create_secret('https://<YOUR_LIVE_URL>/api/cron/release-holds', 'pristine_cron_url');
SELECT vault.create_secret('<YOUR_CRON_SECRET>', 'pristine_cron_secret');

-- 3. Remove any prior schedule with the same name so re-running stays idempotent
DO $$
DECLARE
  existing_job_id BIGINT;
BEGIN
  SELECT jobid INTO existing_job_id
  FROM cron.job
  WHERE jobname = 'pristine-release-expired-holds';

  IF existing_job_id IS NOT NULL THEN
    PERFORM cron.unschedule(existing_job_id);
  END IF;
END $$;

-- 4. Schedule cleanup every 5 minutes
SELECT cron.schedule(
  'pristine-release-expired-holds',
  '*/5 * * * *',
  $$
  SELECT net.http_post(
    url := (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'pristine_cron_url' LIMIT 1),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'pristine_cron_secret' LIMIT 1)
    ),
    body := '{}'::jsonb
  ) AS request_id;
  $$
);

-- Optional verification queries:
-- SELECT jobid, jobname, schedule, active FROM cron.job WHERE jobname = 'pristine-release-expired-holds';
-- SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
