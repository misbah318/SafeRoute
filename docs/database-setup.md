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
- `02_policies.sql` — RLS policies (reference copy of the active policies).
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

## 6. Current database state (verified by read-only REST queries, 19 Dec 2026)
- Anonymous SELECT of `risk_points` succeeds (HTTP 200) and returns 0 rows:
  the table is not seeded yet, and the read policy exposes verified rows only.
- `speed_events` contains 1 row: the manual insert test from 14 Dec 2026
  (test_mode = true, risk_point_id NULL). It proves the anonymous insert path
  and RLS insert policy work.
- All six candidate locations remain unverified candidates in
  `data/risk_points.json`; none has been marked verified.

## 7. Testing performed
- Anonymous read queries against both tables: successful (see Section 6).
- Anonymous test-mode insert: successful (existing 14 Dec row).
- Event insert from the application code path (`SafeRouteDB.insertSpeedEvent`)
  and dashboard refresh after insert: pending browser-level testing once the
  team approves running the seed or accepts candidate-driven simulation.
