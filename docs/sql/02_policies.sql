-- SafeRoute Row Level Security policies.
-- Reference copy of the policies the project already uses. Re-running the
-- drop/create statements below recreates the same behaviour; it does not
-- widen access beyond what exists today.

alter table public.risk_points enable row level security;
alter table public.speed_events enable row level security;

-- Anonymous users may read VERIFIED risk points only.
drop policy if exists "public read verified risk points" on public.risk_points;
create policy "public read verified risk points"
    on public.risk_points
    for select
    to anon
    using (verified = true);

-- Anonymous users may insert speed events only in test mode.
drop policy if exists "public insert test speed events" on public.speed_events;
create policy "public insert test speed events"
    on public.speed_events
    for insert
    to anon
    with check (test_mode = true);

-- No anonymous update or delete policies exist on either table. Keep it that way.

-- PENDING DECISION (do not run without team approval):
-- All six current locations are unverified candidates, and the read policy
-- above hides unverified rows from the browser. If the team wants candidates
-- visible in the database-driven map, either mark reviewed points verified
-- first, or approve this read-only policy for candidate rows:
--
-- drop policy if exists "public read candidate risk points" on public.risk_points;
-- create policy "public read candidate risk points"
--     on public.risk_points
--     for select
--     to anon
--     using (verified = false);
