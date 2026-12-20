# SafeRoute Database Setup

## 1. Database Platform
Supabase (PostgreSQL), project `saferoute` at
https://cjesqpahhjmashumtszq.supabase.co

## 2. Tables

### risk_points
Stores verified road-risk locations.

| Column | Type |
|---|---|
| id | TEXT (Primary Key) |
| type | TEXT |
| label | TEXT |
| latitude | DOUBLE PRECISION |
| longitude | DOUBLE PRECISION |
| advisory_speed_kmh | NUMERIC |
| verified | BOOLEAN |

### speed_events
Stores anonymous overspeed warning events.

| Column | Type |
|---|---|
| id | UUID (Primary Key) |
| risk_point_id | TEXT |
| event_time | TIMESTAMPTZ |
| speed_at_warning_kmh | NUMERIC |
| advisory_speed_kmh | NUMERIC |
| distance_at_warning_m | NUMERIC |
| speed_near_point_kmh | NUMERIC (nullable) |
| test_mode | BOOLEAN |

## 3. Security
- Row Level Security enabled on both tables.
- Anonymous users can read verified risk points only.
- Anonymous users can insert speed events only when test_mode = TRUE.
- No anonymous update or delete policies exist on either table.
- Supabase publishable key used in frontend code only; the secret key is
  never placed in the repository or in browser JavaScript.

## 4. Schema and seed scripts
Reference SQL lives in `docs/sql/`:
- `01_schema.sql` — table definitions (reference copy; the tables already exist).
- `02_policies.sql` — RLS policies (reference copy; incomplete, see section 8).
- `03_seed_risk_points.sql` — inserts the six candidate points with
  `verified = false`, idempotent via `ON CONFLICT (id) DO NOTHING`.
  **Not executed yet; requires team approval before running in Supabase.**

Optional, approval-pending improvements are listed as comments in the SQL
files: a foreign key from `speed_events.risk_point_id` to `risk_points.id`
and an index on `speed_events.risk_point_id`.

## 5. Frontend Connection
Connection file: `js/supabase.js` (client init plus shared helpers:
event insert, verified-point fetch, recent-event fetch, exact counts).

Pages: `driver.html`, `dashboard.html`, `index.html`.

## 6. Current database state
- Anonymous SELECT of `risk_points` succeeds and returns 0 rows: the table is
  not seeded, and the read policy exposes verified rows only (read-only check,
  19 Dec 2026).
- `speed_events` held 1 row on 19 Dec 2026 (manual insert test of 14 Dec). On
  20 Dec 2026 the dashboard showed 5 test-mode events after browser simulation
  runs, saved through the application code path.
- All six candidate locations remain unverified in `data/risk_points.json`.

## 7. Testing performed
- Anonymous read queries against both tables: successful.
- Event insert from `SafeRouteDB.insertSpeedEvent` during browser simulation at
  70 km/h: successful ("Test event saved to Supabase (test_mode = true)").
- Dashboard count and charts updated after the inserts (1 to 5 events).
- Not done: GPS-mode events, seeding `risk_points`, any change to policies.

## 8. Policy review (20 Dec 2026, read-only)
- The repository documents two policies: anonymous read of verified
  `risk_points`, and anonymous insert into `speed_events` only when
  `test_mode = true`.
- The dashboard reads `speed_events` as an anonymous user, so the live project
  must also have a read policy on `speed_events`. It is not in
  `docs/sql/02_policies.sql`. Its name and rule are to be confirmed in the
  Supabase dashboard and added to the reference file.
- `02_policies.sql` was NOT run. Live policy names are unconfirmed; if they
  differ, re-running would add duplicate permissive policies, which combine
  with OR.
- `01_schema.sql` sets `test_mode` default to false; the live default is to be
  confirmed. The application always sends `test_mode = true`.
- Anyone holding the publishable key can insert `test_mode = true` rows with
  no rate limit. Acceptable for a prototype, not for production.
- `03_seed_risk_points.sql` was NOT run. It is non-destructive, but it would
  not change the dashboard (the read policy hides unverified rows), and it
  still holds the old `curve-01` label and three mislocated points.