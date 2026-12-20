# SafeRoute

**Real-time, GPS-based road-risk advisory prototype for rural roads and highways**  
*Hackathon Submission — Theme 1: Safer Speeds on Rural Roads and Highways*

![Stack](https://img.shields.io/badge/Stack-HTML%20%7C%20CSS%20%7C%20JS-2563eb)
![Maps](https://img.shields.io/badge/Maps-Leaflet%20%2B%20OpenStreetMap-16a34a)
![Charts](https://img.shields.io/badge/Analytics-Chart.js-ff6384)
![Database](https://img.shields.io/badge/Backend-Supabase%20PostgreSQL%20%2B%20RLS-3ecf8e)
![Tests](https://img.shields.io/badge/Logic%20Tests-8%2F8%20Passing-brightgreen)
![Status](https://img.shields.io/badge/Status-Prototype%20(Test%20Mode)-f59e0b)

> **Quick Links:** [Repository](https://github.com/misbah318/SafeRoute) · [Live Demo (`[Add GitHub Pages URL]`)](#) · [2-Min Demo Video (`[Add Video URL]`)](#demo) · [Architecture](#architecture) · [Evidence & Testing](#evidence-testing--validation) · [Run Locally](#running-locally)

---

## The Problem

On rural roads and highways, drivers frequently encounter high-risk spots—pedestrian crossings, junctions, sharp bends, and bus stops—where slowing down matters most. Static warning signs are easy to miss, especially in low visibility or unfamiliar stretches, while full connected-vehicle infrastructure is expensive to deploy.

## Our Solution

**SafeRoute** is a lightweight, zero-backend web prototype focused on the **SH1 test stretch through Shamirpet** (a divided highway; 3,402.6 m candidate route) that runs directly in any modern browser:

1. Tracks live vehicle **GPS position and speed** (or replays a **labelled simulation route** for repeatable testing).
2. Identifies the **next upcoming risk point ahead** using Haversine distance and travel heading.
3. Computes a **speed-adaptive warning zone** and compares vehicle speed against an **experimental advisory value** (clearly labelled as non-legal).
4. Triggers a **one-time overspeed warning** per approach—with an optional **spoken voice alert**—and re-arms automatically after passing the zone to prevent alert fatigue.
5. Logs warning events **anonymously to Supabase** (protected by Row Level Security) and visualizes them on a **live Leaflet + Chart.js monitoring dashboard**.

---

## Preview

| Driver View (`driver.html`) | Monitoring Dashboard (`dashboard.html`) |
| :---: | :---: |
| `[Add screenshot or GIF of driver view & overspeed alert]` | `[Add screenshot or GIF of Leaflet map, charts & counts]` |

---

## Key Features

- **Entry Hub (`index.html`)** — Simple launch page linking to the driver advisory view and monitoring dashboard, with clear experimental prototype disclaimers.
- **Driver Advisory View (`driver.html`)** — Live speed, GPS coordinates, next risk point ahead, approximate distance, experimental advisory value, visual overspeed warning banner, optional spoken alert, Start/Stop controls, Normal (25 km/h) / Overspeed (70 km/h) test presets, speed slider, and labelled simulation mode.
- **Monitoring Dashboard (`dashboard.html`)** — Verified risk-point count, unverified candidate count, warning-event count, live monitoring/simulation panel, interactive **Leaflet + OpenStreetMap** map (with verified vs. candidate legend and road network overlay), **Chart.js** analytics (**Speed vs Advisory**, **Warning Trend**, and **Risk Point Distribution**), and recent warning events fetched from Supabase.
- **Speed-Adaptive Warning Engine** — Dynamic warning zone `max(80 m, speed_mps × 5 s)` (5 s reaction/slowdown lead time, 80 m floor) combined with a heading-aware ahead filter (`< 100°`) and `15 m` passed-point threshold.
- **Anti-Fatigue Alerting** — Each risk point fires at most once per approach and re-arms only after moving `zone + 150 m` beyond it.
- **Fail-Safe Speed Handling** — If the browser provides no GPS speed reading, warnings pause instead of estimating or fabricating speed.
- **Shared Detection Core** — `driver.html` and `dashboard.html` reuse the exact same `js/geo.js` and `js/warnings.js` modules so warning behavior stays identical across both views.

---

## Why This Prototype Stands Out

| Dimension | What We Built |
| :--- | :--- |
| **Zero-Backend Deployability** | Static HTML/CSS/JS hosted over HTTPS (GitHub Pages) + Supabase hosted PostgreSQL—no custom server to maintain or scale. |
| **Security & Privacy by Design** | Anonymous logging only, publishable key only in the browser, and strict Supabase **Row Level Security (RLS)**: reads restricted to verified risk points; inserts restricted to `test_mode = true`. |
| **Engineering Rigor** | Detection math decoupled from UI, documented in [`docs/calculations.md`](docs/calculations.md), and covered by repeatable automated unit tests (`8/8 passing`) plus live browser-to-Supabase verification. |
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
    DASH --> MAP["Leaflet + OSM Map\n& Chart.js Analytics"]
    SB <--> DB[("Supabase PostgreSQL\nRLS Enabled")]
```

### Core Modules

| File | Responsibility |
| :--- | :--- |
| `js/geo.js` | Haversine distance, bearing, unit conversion (`m/s ↔ km/h`), real GPS and simulation position sources. |
| `js/warnings.js` | Next-point-ahead selection, dynamic warning-zone logic, overspeed rules, one-time alerts with re-arming. |
| `js/supabase.js` | Supabase connection and shared read/insert helpers (publishable key only). |
| `js/driver.js` | Drives `driver.html` UI, spoken alerts, and Start/Stop/simulation controls (also reused by dashboard live panel). |
| `js/dashboard.js` | Drives `dashboard.html` stats, Leaflet map, Chart.js analytics, and recent events list. |

### Warning Logic Summary

All formulas are implemented in `js/geo.js` and `js/warnings.js` and documented in [`docs/calculations.md`](docs/calculations.md):

- **Distance:** Haversine great-circle distance (`R = 6,371,000 m`), labelled approximate in the UI.
- **Ahead filter:** Point counts as ahead when heading difference `< 100°`; points `< 15 m` are treated as passed. (If heading is unavailable, nearest point is used.)
- **Warning zone:** `zone = max(80 m, speed_mps × 5 s)` — e.g., `80 m` at 25 km/h and `97 m` at 70 km/h.
- **Trigger rule:** Fires only when the point is ahead, GPS speed is known, speed exceeds the experimental advisory value, and distance is inside `zone`.
- **Re-arm rule:** Fires once per approach; re-arms only after moving `zone + 150 m` beyond the point.

### Database & Security (Supabase RLS)

| Table | Anonymous Read | Anonymous Insert | Notes |
| :--- | :--- | :--- | :--- |
| `risk_points` | **Verified rows only** | Denied | Not yet seeded; dashboard falls back to clearly labelled local candidates. Pending seed script lives in `docs/sql/`. |
| `speed_events` | Recent events for dashboard | **Only when `test_mode = true`** | Stores warning events anonymously for testing and monitoring. |

Schema, RLS policies, and the pending candidate seed script live in `docs/sql/`; setup notes are in [`docs/database-setup.md`](docs/database-setup.md).

---

## Running Locally

Clone the repository and serve it over HTTP (browsers block `fetch` of local JSON from `file://`):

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

Full test records are logged in [`docs/test-log.csv`](docs/test-log.csv) and map verification notes in [`docs/point-verification.md`](docs/point-verification.md).

| Check | Log IDs | Status | Details |
| :--- | :--- | :--- | :--- |
| **Automated Logic Tests** | `T-001`–`T-007`, `T-011` | **8 / 8 Pass** | `node tests/logic.test.js` validates Haversine & bearing, warning zone (`max(80 m, speed_mps × 5 s)`), ahead/behind filtering, overspeed/normal/unknown-speed rules, one-time alert + re-arming, and 3,402.6 m simulation route coverage (passes within 6 m of every candidate). |
| **Supabase REST & RLS Check** | `T-008` | **Pass (19 Dec 2026)** | Anonymous reads returned HTTP 200; `risk_points` exposed 0 unverified rows (RLS enforced); `speed_events` returned stored test rows. |
| **HTTP Asset & CDN Checks** | `T-009`–`T-010` | **Pass (19 Dec 2026)** | All local pages/assets/JSON served HTTP 200; Supabase, jsDelivr, unpkg (Leaflet), and OpenStreetMap tiles reachable. |
| **Browser Simulation (Overspeed)** | `T-012` | **Pass (20 Dec 2026)** | At 70 km/h on `crossing-02` (advisory 40 km/h), warning banner fired once at 38 m and saved to Supabase with `test_mode = true`. *(Spoken alert not independently confirmed in log.)* |
| **Dashboard Sync & Charts** | `T-013` | **Pass (20 Dec 2026)** | Warning-event count rose from 1 to 5 across simulation runs; Speed vs Advisory chart rendered saved events; Warning Trend Y-axis uses whole numbers. |
| **Browser Simulation (Normal Speed)** | `T-015` | **Pass (20 Dec 2026)** | At 25 km/h on `crossing-01` (advisory 40 km/h), no warning banner fired and no event was written to Supabase. |
| **Mobile Responsive Layout** | `T-016` | **Pass (20 Dec 2026)** | Checked in Chrome device mode at 400 px width: cards stack, charts fit, monitoring controls wrap, map and events render without overflow. |
| **Map Point Verification (Member D)** | — | **Completed (Issues Logged)** | Audited all 6 candidate pins against OpenStreetMap on 15 Dec 2026; 2 match OSM (pending approval), 3 flagged wrong location, 1 unconfirmed. |
| **Real-Device GPS & On-Road Testing** | `T-014` | **Not Run** | Pending HTTPS field check and safe on-road passenger testing. |
| **Cross-Browser Check** | — | **Not Done** | Planned across desktop and mobile browsers. |

### Candidate Point Audit Status (`data/risk_points.json`)

All **6 locations** are currently **unverified candidates** (`verified: false`) with experimental advisory values (not legal speed limits):

| Point ID | Type | Advisory | OSM Audit Status | Notes |
| :--- | :--- | :---: | :--- | :--- |
| `busstop-01` | `bus_stop` | 30 km/h | Matches OSM (Pending Approval) | Shamirpet bus stop (OSM node `13684639132`); awaiting team approval. |
| `busstop-02` | `bus_stop` | 30 km/h | Matches OSM (Pending Approval) | Shamirpet Police station bus stop; awaiting team approval. |
| `crossing-01` | `crossing` | 40 km/h | Wrong Location | Pin sits ~40–50 m west of SH1 on temple access road; no crossing visible. |
| `crossing-02` | `crossing` | 40 km/h | Unconfirmed | On SH1 southbound carriageway by a side road; needs field check. |
| `curve-01` | `curve` | 40 km/h | Wrong Location | Relabelled as bend on a secondary road near Babaguda (~0.5 km east of SH1). |
| `junction-01` | `junction` | 40 km/h | Wrong Location | On SH1 southbound; nearest mapped side road joins ~80–100 m north. |

---

## Known Limitations

- **Unverified advisory values:** All six locations are unverified candidates with experimental team estimates—not legal speed limits.
- **No speed estimation fallback:** If the browser provides no GPS speed, warnings are paused rather than estimated.
- **Unseeded `risk_points` table:** Because points await verification and team approval, the dashboard currently displays local candidate points, clearly labelled.
- **Simulation vs. real driving:** Simulation output is tagged `test_mode = true` and represents labelled test data, not real driving evidence.
- **1 Hz simulation update rate:** At high simulated speeds, a warning can trigger closer than the zone edge because positions update once per second.
- **Prototype scope:** SafeRoute is an advisory hackathon prototype, not a certified driver-assistance system.

---

## Roadmap

1. **Correct & seed risk points** — Re-pin `crossing-01`, `junction-01`, and `curve-01`, field-check `crossing-02`, record carriageway direction along divided SH1, obtain team approval for `busstop-01`/`busstop-02`, and seed `risk_points` via `docs/sql/`.
2. **Field validation** — Run HTTPS real-device GPS tests and safe on-road passenger testing (plus independent spoken-alert confirmation), logging results in `docs/test-log.csv`.
3. **Cross-browser QA** — Verify geolocation, speech synthesis, and layout across Chrome, Safari, Edge, and mobile browsers.
4. **Higher-precision polling** — Explore faster update cadence to tighten zone-edge trigger accuracy at highway speeds.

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
