-- SafeRoute seed: the six candidate risk points from data/risk_points.json.
-- NOT YET EXECUTED. Requires explicit team approval before running in Supabase.
--
-- Idempotent and non-destructive by design:
--   * ON CONFLICT (id) DO NOTHING means a row that already exists is left
--     completely untouched, including its verified flag and advisory speed.
--   * No UPDATE, no DELETE, no ALTER statements appear anywhere in this file.
--   * Re-running the script any number of times produces the same result.

insert into public.risk_points
    (id, type, label, latitude, longitude, advisory_speed_kmh, verified)
values
    ('crossing-01', 'crossing',  'SH1 crossing north of Shamirpet (A)',      17.6070516, 78.5690131, 40, false),
    ('crossing-02', 'crossing',  'SH1 crossing north of Shamirpet (B)',      17.6062381, 78.5690055, 40, false),
    ('busstop-01',  'bus_stop',  'Shamirpet bus stop',                       17.5961168, 78.5688586, 30, false),
    ('busstop-02',  'bus_stop',  'Shamirpet Police station bus stop',        17.5947464, 78.5692136, 30, false),
    ('curve-01',    'curve',     'SH1 bend south of Shamirpet',              17.590051,  78.574155,  40, false),
    ('junction-01', 'junction',  'SH1 junction south of Shamirpet',           17.58345,   78.57430,   40, false)
on conflict (id) do nothing;
