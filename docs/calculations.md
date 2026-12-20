# SafeRoute Calculations and Assumptions

Member A scope. All formulas below are implemented exactly in `js/geo.js`
(geometry and units) and `js/warnings.js` (selection and warning rules).

## 1. Units

GPS speed from the browser Geolocation API arrives in metres per second; the
app multiplies by 3.6 to display and compare speeds in km/h.
`km/h = m/s * 3.6` and `m/s = km/h / 3.6`.

## 2. Distance to a risk point (Haversine)

For current position (lat1, lon1) and risk point (lat2, lon2), with angles in
radians and Earth radius R = 6,371,000 m:

```
a = sin^2((lat2-lat1)/2) + cos(lat1)*cos(lat2)*sin^2((lon2-lon1)/2)
d = 2*R*asin(sqrt(a))
```

`d` is the great-circle distance in metres. Worked examples computed from the
repository's own coordinates (verified by the automated unit tests):

- busstop-01 (17.5961168, 78.5688586) to busstop-02 (17.5947464, 78.5692136)
  = 157.0 m.
- busstop-01 to crossing-01 (17.6070516, 78.5690131) = 1216.0 m.
- One degree of longitude at the equator computes to 111,195 m, matching the
  accepted value and confirming the implementation.

Distances are labelled approximate in the UI because browser GPS has error;
the PDF requires this honesty.

## 3. Bearing and "ahead" selection

The initial bearing from the vehicle to a point is:

```
theta = atan2(sin(lon2-lon1)*cos(lat2),
              cos(lat1)*sin(lat2) - sin(lat1)*cos(lat2)*cos(lon2-lon1))
bearing = (degrees(theta) + 360) mod 360
```

The difference between the travel heading and that bearing is folded into the
range 0-180 degrees. A point counts as ahead when this difference is under
100 degrees. The upcoming point is the nearest ahead point. Points closer than
15 m are treated as already passed. If the heading is unavailable, no point is
excluded by direction and the nearest point is used, which is the conservative
choice for a prototype. If every remaining point is behind the vehicle, the UI
says so instead of announcing a point as upcoming.

## 4. Warning trigger assumptions

The warning zone (how far before the point a warning may fire) is:

```
zone = max(80 m, speed_mps * 5 s)
```

- 5 seconds is an assumed driver reaction and slowdown lead time, chosen
  conservatively by the team; it is not a measured stopping distance.
- 80 m is the minimum zone so that very slow speeds still give usable notice.
- Examples: 25 km/h gives zone = 80 m (clamped); 70 km/h gives zone = 97 m.

A warning fires only when ALL of the following hold:

1. The point is ahead of the vehicle (Section 3), not behind it.
2. Current speed is known. If GPS speed is unavailable the app shows that
   status and never invents a speed.
3. Current speed exceeds the point's experimental advisory value.
4. The distance to the point is inside the warning zone.

A below-advisory-speed approach never produces a warning, by construction.

## 5. Duplicate-alert prevention

Each risk point fires at most once per approach. The alert state for a point
re-arms only after the vehicle is more than `zone + 150 m` beyond it, so a
second approach can warn again but a single approach cannot repeat. The
database insert helper has a minor in-flight guard keyed on risk point and event time; one-time alerting is done by the alert manager.

## 6. Curve-radius model

Not used. The PDF permits an optional curve-radius estimate; the team chose
not to include one because no verified geometry exists for the candidate
points. Advisory values remain team estimates and are labelled as experimental
advisory values, not legal speed limits and not officially safe speeds.

## 7. Limitations

- Advisory speeds are unverified experimental values attached to unverified
  candidate locations; none of the six current points is verified.
- Browser GPS may be noisy or unavailable; distance and speed are approximate.
- Risk locations were collected manually from OpenStreetMap and team
  observation, not discovered automatically.
- The simulation moves a virtual vehicle along a route built through the
  candidate points; it demonstrates logic only and all its events are stored
  with test_mode = true. It is not real driving evidence.
- Two of the six points (crossing-01, curve-01) are known to be mislocated; junction-01 was corrected from the map check and still needs a field check; see docs/point-verification.md.
