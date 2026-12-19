# SafeRoute

GPS-based road-risk advisory prototype for Theme 1: Safer Speeds on Rural
Roads and Highways. SafeRoute reads GPS position and speed, finds the next
risk point ahead on the test stretch, compares vehicle speed against an
experimental advisory value and raises a one-time overspeed warning with an
optional spoken alert. Warning events are stored anonymously in Supabase and
shown on a Leaflet map dashboard.

## Pages
- `index.html` — entry page.
- `driver.html` — driver page: speed, position, next risk point, distance,
  advisory value, overspeed warning, spoken alert, Start/Stop, simulation mode.
- `dashboard.html` — verified risk-point count, unverified candidate count,
  warning-event count, live monitoring/simulation panel, Leaflet map and
  recent warning events from Supabase.

## Architecture
Static HTML/CSS/JavaScript hosted over HTTPS (GitHub Pages), Leaflet with
OpenStreetMap tiles for maps, and Supabase (hosted PostgreSQL) for storage.
No backend server. `js/geo.js` provides geometry, unit conversion, real GPS
and simulation position sources; `js/warnings.js` provides next-point-ahead
selection and warning rules; `js/supabase.js` holds the connection and
shared read/insert helpers; `js/driver.js` and `js/dashboard.js` drive the two
pages and intentionally reuse the same detection logic.

## Running locally
Serve the folder over HTTP (browser `fetch` of local JSON does not work from
`file://`):

```
python -m http.server 8020
```

Then open `http://localhost:8020/index.html`. Real device GPS also requires
HTTPS or localhost, plus location permission.

## Database
Supabase project with two tables, `risk_points` and `speed_events`, both
under Row Level Security: anonymous users can read verified risk points only
and can insert speed events only with `test_mode = true`. Schema, policies
and the pending candidate seed script live in `docs/sql/`; setup notes are in
`docs/database-setup.md`. Only the publishable key is used in the browser.

## Test results
Automated logic tests (Node.js) covering distance, bearing, next-point-ahead
selection, warning-zone assumptions, overspeed/normal-speed behaviour,
duplicate-alert prevention and simulation route coverage all pass; details and
results are recorded row by row in `docs/test-log.csv`. Anonymous Supabase
reads and the application insert path are covered there too. Browser-level
and on-road passenger testing are pending and are not claimed as done.

## Limitations
- All six current locations are unverified candidates with experimental
  advisory values; none is a legal speed limit or an officially safe speed.
- The database risk-point table is not seeded yet; the dashboard therefore
  shows candidates from `data/risk_points.json`, clearly labelled.
- Simulation output is labelled test data and is not real driving evidence.
- Browser GPS may be noisy or unavailable; distances and speeds are approximate.
- This is an advisory prototype, not a certified driver-assistance system.

## Team contributions
- Member A — road-risk data and calculations: `data/risk_points.json`,
  `data/osm_roads.json` (Overpass export), `docs/calculations.md`,
  `docs/test-route.md`.
- Member B — driver app, GPS and voice: `driver.html`, `css/style.css`,
  `js/geo.js`, `js/warnings.js`, `js/driver.js`, `index.html`.
- Member C — Supabase database and dashboard: `js/supabase.js`,
  `dashboard.html`, `js/dashboard.js`, `docs/database-setup.md`,
  `docs/sql/`.
- Member D — test route, validation and evidence: `docs/point-verification.md`,
  `docs/test-log.csv`, `docs/demo-script.md`, README evidence section.

## Demo
Two-minute demonstration script: `docs/demo-script.md`. Video link: pending.
