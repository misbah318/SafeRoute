# SafeRoute Demonstration Script

Target length: two minutes. Record the browser screen; add a safe
passenger-shot of the test road only if available. Never film while driving or
show identifiable people or number plates.

## 0:00–0:20 — Problem and road
- Theme 1: safer speeds on rural roads and highways.
- Test stretch: SH1 through Shamirpet, chosen for its crossings, bus stops,
  bend and junction, where vehicle speed matters.
- Say plainly: advisory values are experimental team estimates, not legal
  speed limits, and none of the six locations is verified yet, and three are known to be mislocated.

## 0:20–1:30 — Working application
1. Open `index.html`, then `driver.html`. Point out the Start/Stop control and
   the simulation-mode label ("labelled test data").
2. Press Start with the speed slider at 40 km/h. Show speed, position, next
   risk point, distance and advisory value updating each second.
3. Press "Normal speed (25)": show the status line staying at or below the
   advisory value with no warning banner.
4. Press "Overspeed (70)" while approaching a point: show the warning banner
   and the spoken alert firing once, not repeatedly.
5. Open `dashboard.html`: verified risk-point count (currently 0, honestly),
   candidate count (6), warning-event count incremented, map with orange
   candidate markers, and the recent-events list showing the just-saved
   simulation event labelled "test/simulated data".

## 1:30–2:00 — Evidence and next steps
- Show `docs/test-log.csv` with the executed automated tests and state that
  browser-level and field testing are pending.
- Next steps: verify the six candidate points, seed the database after
  approval, and test on a real road as a passenger.
- Closing line: a reproducible overspeed-warning demonstration on labelled
  simulated data, with honest limitations.
