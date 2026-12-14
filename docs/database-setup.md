
# SafeRoute Database Setup

## 1. Database Platform
Supabase (PostgreSQL)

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
| speed_near_point_kmh | NUMERIC |
| test_mode | BOOLEAN |

## 3. Security
- Row Level Security (RLS) enabled on both tables.
- Anonymous users can read verified risk points.
- Anonymous users can insert test events only.
- Supabase Publishable key used in frontend.
- Secret key must never be exposed in frontend code.

## 4. Frontend Connection
Connection file: js/supabase.js

Dashboard files:
- dashboard.html
- js/dashboard.js

## 5. Testing
- Supabase connection: Successful.
- Verified risk-point SELECT: Successful.
- Test speed-event INSERT: Successful.
