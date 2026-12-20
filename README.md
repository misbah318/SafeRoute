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
python -m http.server 8000
```

Then open `http://localhost:8000/index.html`. Real device GPS also requires
HTTPS or localhost, plus location permission.

## Database
Supabase project with two tables, `risk_points` and `speed_events`, both
under Row Level Security: anonymous users can read verified risk points only
and can insert speed events only with `test_mode = true`. Schema, policies
and the pending candidate seed script live in `docs/sql/`; setup notes are in
`docs/database-setup.md`. Only the publishable key is used in the browser.

## Test results
- Automated logic tests: `node tests/logic.test.js` covers distance, warning
  zone, overspeed/normal/unknown-speed rules, one-time alerts with re-arming,
  and simulation route coverage. All 8 tests pass.
- Browser simulation (tested 20 Dec 2026): the overspeed warning fired once
  per approach, the event was saved to Supabase with `test_mode = true`, and
  the dashboard count and charts updated.
- Not done: GPS mode on a real device, on-road passenger testing, and a
  cross-browser check. Dashboard mobile layout was checked in Chrome device mode (see T-016). Details are in `docs/test-log.csv`.

## Limitations
- All six locations are unverified candidates with experimental advisory
  values, not legal speed limits.
- Member D's map check (OpenStreetMap, 20 Dec 2026): `busstop-01` and `busstop-02` match the map; `junction-01` was moved to the mapped side-road junction on SH1 northbound; no crossing is mapped at `crossing-01` (the pin is on a temple access road) or `crossing-02` (a side-road junction); and no sharp bend was found on SH1 for `curve-01`, which is relabelled as a bend on a secondary road. None has had a field check, so all six stay unverified.
- If the browser gives no GPS speed, warnings are paused. The app does not
  estimate speed.
- The `risk_points` table is not seeded, so the dashboard shows local
  candidates, clearly labelled.
- Simulation output is labelled test data, not real driving evidence. At high
  simulated speeds a warning can fire closer than the zone edge because
  positions update once per second.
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
Two-minute demonstration script: `docs/demo-script.md`. Video link: https://drive.google.com/file/d/1KgERtTEm_wSXjQ7aTLZ6OszjFIcfdW7e/view?usp=drive_link.