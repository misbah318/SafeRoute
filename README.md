# SafeRoute

**Real-time, GPS-based road-risk advisory prototype for rural roads and highways**  
*Hackathon Submission — Theme 1: Safer Speeds on Rural Roads and Highways*

![Stack](https://img.shields.io/badge/Stack-HTML%20%7C%20CSS%20%7C%20JS-2563eb)
![Map](https://img.shields.io/badge/Maps-Leaflet%20%2B%20OpenStreetMap-16a34a)
![Database](https://img.shields.io/badge/Backend-Supabase%20PostgreSQL%20%2B%20RLS-3ecf8e)
![Tests](https://img.shields.io/badge/Logic%20Tests-8%2F8%20Passing-brightgreen)
![Status](https://img.shields.io/badge/Status-Prototype%20(Test%20Mode)-f59e0b)

> **Quick Links:** [Repository](https://github.com/misbah318/SafeRoute) · [Live Demo (`[Add GitHub Pages URL]`)](#) · [2-Min Demo Video (`[Add Video URL]`)](#demo) · [Architecture](#architecture) · [Evidence & Testing](#evidence-testing--validation) · [Run Locally](#running-locally)

---

## The Problem

On rural roads and highways, drivers frequently encounter high-risk spots—pedestrian crossings, junctions, sharp bends, and bus stops—where slowing down matters most. Static warning signs are easy to miss, especially in low visibility or unfamiliar stretches, while full connected-vehicle infrastructure is expensive to deploy.

## Our Solution

**SafeRoute** is a lightweight, zero-backend web prototype that runs right in the browser:

1. Tracks live vehicle **GPS position and speed** (or replays a **simulation route** for repeatable testing).
2. Identifies the **next upcoming risk point** along the test stretch.
3. Compares vehicle speed against an **experimental advisory value** (clearly marked as non-legal).
4. Triggers a **one-time overspeed warning** per approach—with an optional **spoken voice alert**—and re-arms automatically for the next zone to prevent alert fatigue.
5. Logs warning events **anonymously to Supabase** (locked down with Row Level Security) and visualizes them on a **live Leaflet + OpenStreetMap dashboard**.

---

## Preview

| Driver View (`driver.html`) | Monitoring Dashboard (`dashboard.html`) |
| :---: | :---: |
| `[Add screenshot or GIF of driver view & overspeed alert]` | `[Add screenshot or GIF of Leaflet map & dashboard counts]` |

---

## Key Features

- **Driver Advisory View (`driver.html`)** — Live speed, GPS coordinates, next risk point ahead, distance to zone, experimental advisory value, visual overspeed warning, optional spoken alert, Start/Stop controls, and built-in simulation mode.
- **Monitoring Dashboard (`dashboard.html`)** — Verified risk-point count, unverified candidate count, warning-event count, live monitoring/simulation panel, interactive Leaflet map (OpenStreetMap tiles), charts, and recent warning events fetched from Supabase.
- **Entry Hub (`index.html`)** — Simple launch page connecting the driver interface and monitoring dashboard.
- **Anti-Fatigue Alert Logic** — One-time warning per approach with automatic re-arming so drivers aren't spammed inside a hazard zone.
- **Fail-Safe Speed Handling** — If the browser provides no GPS speed reading, warnings pause instead of guessing or fabricating speed.
- **Shared Detection Core** — Both `driver.html` and `dashboard.html` reuse the exact same geometry and warning modules (`js/geo.js` and `js/warnings.js`) so behavior stays consistent across views.

---

## Why This Prototype Stands Out

| Dimension | What We Built |
| :--- | :--- |
| **Zero-Backend Deployability** | Pure static HTML/CSS/JS hosted over HTTPS (GitHub Pages) + Supabase hosted PostgreSQL—runs on any modern browser with no server to maintain. |
| **Security & Privacy by Design** | Anonymous logging only, publishable key only in the browser, and strict Supabase **Row Level Security (RLS)**: reads restricted to verified risk points; inserts restricted to `test_mode = true`. |
| **Engineering Discipline** | Logic decoupled from UI and verified with automated unit tests (`8/8 passing`) plus end-to-end simulation testing against live Supabase. |
| **Transparent Data Governance** | Every candidate point is audited against OpenStreetMap. Unverified spots, misplaced pins, and simulation events are **explicitly labelled** rather than misrepresented as ground truth. |

---

## Architecture

```mermaid
flowchart LR
    GPS["GPS / Simulation Source\n(js/geo.js)"] --> WARN["Next-Point & Warning Engine\n(js/warnings.js)"]
    DATA["Risk Points\n(Verified DB / Local Candidates)"] --> WARN
    WARN --> DRIVER["Driver App\n(driver.html + js/driver.js)"]
    WARN --> DASH["Dashboard\n(dashboard.html + js/dashboard.js)"]
    DRIVER --> VOICE["Visual Warning +\nOptional Spoken Alert"]
    DRIVER --> SB["Supabase Client\n(js/supabase.js)"]
    DASH --> MAP["Leaflet +\nOpenStreetMap Tiles"]
    SB <--> DB[("Supabase PostgreSQL\nRLS Enabled")]
```

### Module Breakdown

| File | Responsibility |
| :--- | :--- |
| `js/geo.js` | Geometry helpers, unit conversion, real GPS and simulation position sources. |
| `js/warnings.js` | Next-point-ahead selection, warning-zone logic, overspeed checks, one-time alert + re-arming rules. |
| `js/supabase.js` | Supabase connection and shared read/insert helpers (publishable key only). |
| `js/driver.js` | Drives `driver.html` UI, voice alerts, and Start/Stop/simulation flow. |
| `js/dashboard.js` | Drives `dashboard.html` counts, live monitoring/simulation panel, Leaflet map, charts, and recent events. |

### Database & Security (Supabase RLS)

No backend server is required. Data access is enforced directly at the database layer via PostgreSQL **Row Level Security**:

| Table | Anonymous Read | Anonymous Insert | Notes |
| :--- | :--- | :--- | :--- |
| `risk_points` | **Verified rows only** | Denied | Not yet seeded; dashboard currently falls back to clearly labelled local candidates. Pending seed script lives in `docs/sql/`. |
| `speed_events` | Recent events for dashboard | **Only when `test_mode = true`** | Stores warning events anonymously for testing and monitoring. |

Schema, RLS policies, and the pending candidate seed script are in `docs/sql/`, with setup instructions in [`docs/database-setup.md`](docs/database-setup.md).

---

## Running Locally

Because browsers block `fetch` of local JSON files over `file://`, clone the repo and serve the folder over HTTP:

```bash
git clone https://github.com/misbah318/SafeRoute.git
cd SafeRoute
python -m http.server 8000
```

Then open **`http://localhost:8000/index.html`**.

> **GPS requirement:** Real device GPS requires **HTTPS** (e.g., GitHub Pages) or `localhost`, plus browser location permission.

### Run Automated Logic Tests

```bash
node tests/logic.test.js
```

---

## Evidence, Testing & Validation

Full logs are tracked in [`docs/test-log.csv`](docs/test-log.csv) and [`docs/point-verification.md`](docs/point-verification.md).

| Check | Status | Details |
| :--- | :--- | :--- |
| **Automated Logic Tests** | **8 / 8 Passing** | `node tests/logic.test.js` covers distance calculation, warning zone detection, overspeed/normal/unknown-speed rules, one-time alerts with re-arming, and simulation route coverage. |
| **Browser Simulation + Live DB** | **Passed (20 Dec 2026)** | Overspeed warning fired once per approach, event persisted to Supabase with `test_mode = true`, and dashboard count and charts updated. |
| **Map Point Verification (Member D)** | **Completed (Issues Logged)** | Audited all 6 candidate locations against OpenStreetMap; flagged misplaced/unconfirmed pins before seeding (see table below). |
| **Real-Device GPS Mode** | Not Yet Done | Planned next step (requires HTTPS test host + field device). |
| **On-Road Passenger Testing** | Not Yet Done | Planned after candidate pins are verified and approved. |
| **Cross-Browser Check** | Not Yet Done | Planned across mobile & desktop browsers. |

### Candidate Point Audit Status

All **6 locations** are currently **unverified candidates** with experimental advisory values (not legal speed limits):

| Point ID | Status | Notes |
| :--- | :--- | :--- |
| `busstop-01` | Matches OSM (Pending Approval) | Matches OpenStreetMap; not marked verified pending team approval. |
| `busstop-02` | Matches OSM (Pending Approval) | Matches OpenStreetMap; not marked verified pending team approval. |
| `crossing-01` | Needs Correction | Not at the intended SH1 location. |
| `junction-01` | Needs Correction | Not at the intended SH1 location. |
| `curve-01` | Needs Correction | Not at the intended SH1 location; relabelled as a bend on a secondary road. |
| `crossing-02` | Unconfirmed | Requires verification before approval. |

---

## Known Limitations

- **Unverified advisory values:** All six locations are unverified candidates with experimental advisory values—not legal speed limits.
- **No speed estimation fallback:** If the browser provides no GPS speed, warnings are paused rather than estimated.
- **Unseeded `risk_points` table:** Because points await team verification/approval, the dashboard currently displays local candidate points, clearly labelled.
- **Simulation vs. real driving:** Simulation output is explicitly tagged as test data (`test_mode = true`), not real-world driving evidence.
- **1 Hz simulation update rate:** At high simulated speeds, a warning can trigger slightly closer than the zone edge because positions update once per second.
- **Prototype scope:** SafeRoute is an advisory hackathon prototype, not a certified driver-assistance system.

---

## Roadmap

1. **Correct & seed risk points** — Re-pin `crossing-01`, `junction-01`, and `curve-01`, confirm `crossing-02`, obtain team sign-off on `busstop-01`/`busstop-02`, and seed `risk_points` via `docs/sql/`.
2. **Field validation** — Run HTTPS real-device GPS tests and safe on-road passenger testing, logging results in `docs/test-log.csv`.
3. **Cross-browser QA** — Verify speech synthesis, geolocation, and layout across Chrome, Safari, Edge, and mobile browsers.
4. **Detection polish** — Evaluate higher-frequency position updates to tighten zone-edge trigger precision at highway speeds.

---

## Project Structure

```text
├── index.html
├── driver.html
├── dashboard.html
├── css/
│   └── style.css
├── js/
│   ├── geo.js
│   ├── warnings.js
│   ├── supabase.js
│   ├── driver.js
│   └── dashboard.js
├── data/
│   ├── risk_points.json
│   └── osm_roads.json          # Overpass export
├── tests/
│   └── logic.test.js
└── docs/
    ├── calculations.md
    ├── test-route.md
    ├── database-setup.md
    ├── point-verification.md
    ├── test-log.csv
    ├── demo-script.md
    └── sql/                    # Schema, RLS policies, pending seed script
```

---

## Team Contributions

| Member | Role | Deliverables |
| :--- | :--- | :--- |
| **Member A** | Road-Risk Data & Calculations | `data/risk_points.json`, `data/osm_roads.json` (Overpass export), `docs/calculations.md`, `docs/test-route.md` |
| **Member B** | Driver App, GPS & Voice | `driver.html`, `css/style.css`, `js/geo.js`, `js/warnings.js`, `js/driver.js`, `index.html` |
| **Member C** | Supabase Database & Dashboard | `js/supabase.js`, `dashboard.html`, `js/dashboard.js`, `docs/database-setup.md`, `docs/sql/` |
| **Member D** | Test Route, Validation & Evidence | `docs/point-verification.md`, `docs/test-log.csv`, `docs/demo-script.md`, README evidence section |

---

## Demo

- **2-minute demonstration script:** [`docs/demo-script.md`](docs/demo-script.md)
- **Demo video:** `[Add video link here — pending]`

---

*Built as an advisory prototype for Theme 1: Safer Speeds on Rural Roads and Highways. Always obey posted speed limits and drive safely.*
