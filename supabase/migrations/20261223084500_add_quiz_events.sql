-- Additive: anonymous funnel counter for /quiz. No personal data, no IP, no identifier.
-- Does not touch existing accounts, profiles, preinscriptions or quiz participations.
create table if not exists public.quiz_events (
  id uuid primary key default gen_random_uuid(),
  event text not null check (event in ('start','questions_done','submitted')),
  created_at timestamptz not null default now()
);
alter table public.quiz_events enable row level security;
revoke all on public.quiz_events from anon, authenticated;
grant insert on public.quiz_events to anon, authenticated;
grant all on public.quiz_events to service_role;
-- Insert only: no SELECT, UPDATE or DELETE policy, so nothing is publicly readable.
create policy "Anyone can record a quiz event" on public.quiz_events
  for insert to anon, authenticated
  with check (event in ('start','questions_done','submitted'));
