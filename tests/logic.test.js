const assert = require("assert");
const fs = require("fs");
const path = require("path");
const geo = require("../js/geo.js");
const warnings = require("../js/warnings.js");
const points = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "risk_points.json"), "utf8"));
const bus1 = points.find(p => p.id === "busstop-01");
let passed = 0;
function test(name, fn) { fn(); passed++; console.log("PASS  " + name); }

test("haversine: 1 deg longitude at equator ~ 111195 m", () => {
  assert(Math.abs(geo.haversineM(0, 0, 0, 1) - 111195) < 50);
});
test("warning zone: 25 km/h = 80 m, 70 km/h ~ 97 m", () => {
  assert.strictEqual(warnings.warningZoneM(25), 80);
  assert(Math.abs(warnings.warningZoneM(70) - 97.2) < 0.5);
});
const lat50 = bus1.latitude - 50 / 111195;
const pos = (speed, heading) => ({ latitude: lat50, longitude: bus1.longitude, speedKmh: speed, headingDeg: heading });
test("overspeed 70 vs 30 inside zone warns", () => {
  const r = warnings.evaluate(pos(70, 0), [bus1]);
  assert.strictEqual(r.shouldWarn, true);
  assert(r.distanceM > 45 && r.distanceM < 55);
});
test("normal speed 25 vs 30 does not warn", () => {
  assert.strictEqual(warnings.evaluate(pos(25, 0), [bus1]).shouldWarn, false);
});
test("unknown speed never warns", () => {
  const r = warnings.evaluate(pos(null, 0), [bus1]);
  assert.strictEqual(r.speedKnown, false);
  assert.strictEqual(r.shouldWarn, false);
});
test("point behind the vehicle is not 'ahead'", () => {
  assert.strictEqual(warnings.evaluate(pos(70, 180), [bus1]).behind, true);
});
test("alert fires once, then re-arms after zone + 150 m", () => {
  const a = warnings.createAlertManager();
  assert.strictEqual(a.decide("x", 50, 97, true), true);
  assert.strictEqual(a.decide("x", 40, 97, true), false);
  assert.strictEqual(a.decide("x", 300, 97, false), false);
  assert.strictEqual(a.decide("x", 50, 97, true), true);
});
test("simulation route passes within 10 m of every candidate point", () => {
  const route = geo.buildRoute(points);
  const len = geo.routeLengthM(route);
  points.forEach(p => {
    let min = Infinity;
    for (let m = 0; m <= len; m += 1) {
      const q = geo.pointAtDistance(route, m);
      min = Math.min(min, geo.haversineM(q.latitude, q.longitude, p.latitude, p.longitude));
    }
    assert(min < 10, p.id + " min distance " + min);
  });
});
console.log("\n" + passed + " tests passed.");
