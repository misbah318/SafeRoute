-- SafeRoute schema (reference copy of the tables that already exist in Supabase).
-- Safe to run on an empty project; NOT needed on the existing project, which
-- already has both tables. Kept in the repository so setup is reproducible.

create table if not exists public.risk_points (
    id text primary key,
    type text not null,
    label text not null,
    latitude double precision not null,
    longitude double precision not null,
    advisory_speed_kmh numeric not null,
    verified boolean not null default false
);

create table if not exists public.speed_events (
    id uuid primary key default gen_random_uuid(),
    risk_point_id text,
    event_time timestamptz not null default now(),
    speed_at_warning_kmh numeric not null,
    advisory_speed_kmh numeric not null,
    distance_at_warning_m numeric not null,
    speed_near_point_kmh numeric,
    test_mode boolean not null default false
);

-- Optional integrity improvement, needs team approval before running:
-- alter table public.speed_events
--     add constraint speed_events_risk_point_fk
--     foreign key (risk_point_id) references public.risk_points (id);

-- Optional read-performance improvement, needs team approval before running:
-- create index if not exists speed_events_risk_point_idx
--     on public.speed_events (risk_point_id);
