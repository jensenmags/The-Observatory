-- The Antechamber's own signup capture.
--
-- Deliberately not the live site's `observer_applications` table -- this repo
-- has no access to that project's schema or credentials, and guessing at both
-- would risk a silent write into someone else's production waitlist. This
-- table exists so the teaser's own promise ("an email is stored only if you
-- type one") is literally true wherever this repo's own Supabase project is
-- used. Folding it into an existing waitlist table instead is a deliberate
-- choice for whoever owns that project to make -- see docs/LOVABLE-TEACH-PROMPT.md.

create table if not exists public.antechamber_signups (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  first_name  text not null,
  email       text not null,
  birth_date  date,
  birth_time  text,
  birth_place text
);

alter table public.antechamber_signups enable row level security;

-- No policies for anon or authenticated, on purpose -- matching the live
-- site's own posture on observer_applications. The only write path is the
-- edge function's service-role client, which bypasses RLS entirely.
revoke all on public.antechamber_signups from anon, authenticated;
grant all on public.antechamber_signups to service_role;
