// SafeRoute - geometry, unit conversion and GPS/simulation position sources.
// Member B scope (js/geo.js). Pure logic only: no DOM access, so the same
// functions can be unit-tested in Node.js and reused by the dashboard.

(function (global) {
    "use strict";

    function toRad(deg) { return deg * Math.PI / 180; }
    function toDeg(rad) { return rad * 180 / Math.PI; }

    // Great-circle distance in metres between two lat/lon points (Haversine).
    function haversineM(lat1, lon1, lat2, lon2) {
        var R = 6371000;
        var dLat = toRad(lat2 - lat1);
        var dLon = toRad(lon2 - lon1);
        var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
                Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * R * Math.asin(Math.sqrt(a));
    }

    // Initial bearing from point 1 to point 2, degrees clockwise from north.
    function bearingDeg(lat1, lon1, lat2, lon2) {
        var y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
        var x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
                Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
        return (toDeg(Math.atan2(y, x)) + 360) % 360;
    }

    // Smallest angle between two bearings, 0..180 degrees.
    function angularDiff(a, b) {
        var d = Math.abs((a - b) % 360);
        return d > 180 ? 360 - d : d;
    }

    function msFromKmh(kmh) { return kmh / 3.6; }
    function kmhFromMs(ms) { return ms * 3.6; }

    // ---- Simulation engine ------------------------------------------------
    // Moves a virtual vehicle along a north-to-south route that passes through
    // every risk point, so the same warning logic used for real GPS can be
    // demonstrated without driving. All simulation output is flagged as test
    // data; events are always stored with test_mode = true.

    function routeLengthM(route) {
        var total = 0;
        for (var i = 1; i < route.length; i++) {
            total += haversineM(route[i - 1].latitude, route[i - 1].longitude,
                                route[i].latitude, route[i].longitude);
        }
        return total;
    }

    function buildRoute(points) {
        var ordered = points.slice().sort(function (a, b) { return b.latitude - a.latitude; });
        var coords = ordered.map(function (p) {
            return { latitude: p.latitude, longitude: p.longitude };
        });
        var first = coords[0];
        var last = coords[coords.length - 1];
        var start = { latitude: first.latitude + 0.0025, longitude: first.longitude };
        var end = { latitude: last.latitude - 0.0025, longitude: last.longitude };
        return [start].concat(coords, [end]);
    }

    function pointAtDistance(route, metres) {
        var remaining = metres;
        var a = route[0];
        for (var i = 1; i < route.length; i++) {
            var b = route[i];
            var seg = haversineM(a.latitude, a.longitude, b.latitude, b.longitude);
            if (remaining <= seg) {
                var t = seg === 0 ? 0 : remaining / seg;
                return {
                    latitude: a.latitude + (b.latitude - a.latitude) * t,
                    longitude: a.longitude + (b.longitude - a.longitude) * t
                };
            }
            remaining -= seg;
            a = b;
        }
        return { latitude: route[route.length - 1].latitude,
                 longitude: route[route.length - 1].longitude };
    }

    function Simulation(points, onTick) {
        var self = this;
        this.route = buildRoute(points);
        this.routeLengthM = routeLengthM(this.route);
        this.travelledM = 0;
        this.speedKmh = 40;
        this.running = false;
        this.timer = null;
        this._lastPosition = null;
        this.finished = false;

        this.position = function () {
            var p = pointAtDistance(self.route, self.travelledM);
            var headingDeg = null;
            if (self._lastPosition) {
                headingDeg = bearingDeg(self._lastPosition.latitude, self._lastPosition.longitude,
                                         p.latitude, p.longitude);
            }
            return {
                latitude: p.latitude,
                longitude: p.longitude,
                speedKmh: self.speedKmh,
                headingDeg: headingDeg,
                simulated: true
            };
        };

        this._tick = function () {
            self._lastPosition = self.position();
            self.travelledM += msFromKmh(self.speedKmh) * 1; // one-second ticks
            if (self.travelledM >= self.routeLengthM) {
                self.travelledM = self.routeLengthM;
                self.stop();
                self.finished = true;
            }
            if (typeof onTick === "function") onTick(self.position(), self.finished);
        };
    }

    Simulation.prototype.start = function () {
        if (this.running) return;
        this.running = true;
        this.finished = false;
        this.timer = setInterval(this._tick, 1000);
    };

    Simulation.prototype.stop = function () {
        this.running = false;
        if (this.timer) { clearInterval(this.timer); this.timer = null; }
    };

    Simulation.prototype.reset = function () {
        this.stop();
        this.travelledM = 0;
        this._lastPosition = null;
        this.finished = false;
    };

    Simulation.prototype.setSpeed = function (kmh) {
        this.speedKmh = Math.max(0, Number(kmh) || 0);
    };

    // ---- Real GPS source --------------------------------------------------
    // Wraps navigator.geolocation.watchPosition. Coordinates arrive in the
    // same shape as simulation output, so js/warnings.js treats both alike.

    function GpsSource(onUpdate, onError) {
        this.watchId = null;
        var self = this;
        this.start = function () {
            if (!navigator.geolocation) {
                if (onError) onError("Geolocation is not available in this browser.");
                return;
            }
            self.watchId = navigator.geolocation.watchPosition(function (pos) {
                var speedKmh = null;
                if (pos.coords && typeof pos.coords.speed === "number" && !isNaN(pos.coords.speed)) {
                    speedKmh = kmhFromMs(pos.coords.speed);
                }
                onUpdate({
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude,
                    speedKmh: speedKmh,
                    headingDeg: (pos.coords && typeof pos.coords.heading === "number") ? pos.coords.heading : null,
                    accuracyM: pos.coords.accuracy || null,
                    simulated: false
                });
            }, function (err) {
                if (onError) onError("GPS error: " + err.message);
            }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 });
        };
        this.stop = function () {
            if (self.watchId !== null) {
                navigator.geolocation.clearWatch(self.watchId);
                self.watchId = null;
            }
        };
    }

    var api = {
        haversineM: haversineM,
        bearingDeg: bearingDeg,
        angularDiff: angularDiff,
        msFromKmh: msFromKmh,
        kmhFromMs: kmhFromMs,
        buildRoute: buildRoute,
        routeLengthM: routeLengthM,
        pointAtDistance: pointAtDistance,
        Simulation: Simulation,
        GpsSource: GpsSource
    };

    global.SafeRouteGeo = api;
    if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
