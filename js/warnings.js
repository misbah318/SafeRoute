
// SafeRoute - next-risk-point selection and overspeed warning rules.
// Member B scope (js/warnings.js). Pure logic only.

(function (global) {
    "use strict";

    var geo = global.SafeRouteGeo;

    if (!geo) {
        throw new Error("SafeRouteGeo module is required.");
    }

    // Tunable assumptions documented in docs/calculations.md.
    var AHEAD_LIMIT_DEG = 100;
    var MIN_TRIGGER_M = 80;
    var REACTION_SECONDS = 5;
    var RESET_BUFFER_M = 150;
    var PASSED_RADIUS_M = 15;

    function warningZoneM(speedKmh) {
        var speed = Number(speedKmh);

        if (!Number.isFinite(speed) || speed < 0) {
            return MIN_TRIGGER_M;
        }

        var lead = geo.msFromKmh(speed) * REACTION_SECONDS;

        return Math.max(MIN_TRIGGER_M, lead);
    }

    function nextPointAhead(position, points) {
        if (!position ||
            !Array.isArray(points) ||
            !Number.isFinite(Number(position.latitude)) ||
            !Number.isFinite(Number(position.longitude))) {
            return null;
        }

        var best = null;
        var bestDist = Infinity;

        var fallback = null;
        var fallbackDist = Infinity;

        for (var i = 0; i < points.length; i++) {
            var p = points[i];

            if (!p ||
                !Number.isFinite(Number(p.latitude)) ||
                !Number.isFinite(Number(p.longitude))) {
                continue;
            }

            var d = geo.haversineM(
                Number(position.latitude),
                Number(position.longitude),
                Number(p.latitude),
                Number(p.longitude)
            );

            if (!Number.isFinite(d) || d < PASSED_RADIUS_M) {
                continue;
            }

            var aligned = true;

            if (position.headingDeg !== null &&
                position.headingDeg !== undefined &&
                Number.isFinite(Number(position.headingDeg))) {

                var brg = geo.bearingDeg(
                    Number(position.latitude),
                    Number(position.longitude),
                    Number(p.latitude),
                    Number(p.longitude)
                );

                aligned =
                    geo.angularDiff(brg, Number(position.headingDeg)) <
                    AHEAD_LIMIT_DEG;
            }

            if (aligned && d < bestDist) {
                best = p;
                bestDist = d;
            }

            if (d < fallbackDist) {
                fallback = p;
                fallbackDist = d;
            }
        }

        if (best) {
            return {
                point: best,
                distanceM: bestDist,
                behind: false
            };
        }

        if (fallback) {
            return {
                point: fallback,
                distanceM: fallbackDist,
                behind: true
            };
        }

        return null;
    }

    function evaluate(position, points) {
        var upcoming = nextPointAhead(position, points);

        if (!upcoming) {
            return null;
        }

        var speed = position.speedKmh;
        var speedKnown =
            speed !== null &&
            speed !== undefined &&
            Number.isFinite(Number(speed)) &&
            Number(speed) >= 0;

        var advisory = Number(upcoming.point.advisory_speed_kmh);

        if (!Number.isFinite(advisory)) {
            return null;
        }

        var speedValue = speedKnown ? Number(speed) : null;

        var zoneM = speedKnown
            ? warningZoneM(speedValue)
            : MIN_TRIGGER_M;

        var overspeed =
            speedKnown && speedValue > advisory;

        var inZone =
            upcoming.distanceM <= zoneM &&
            !upcoming.behind;

        return {
            point: upcoming.point,
            distanceM: upcoming.distanceM,
            behind: upcoming.behind,
            zoneM: zoneM,
            speedKnown: speedKnown,
            overspeed: overspeed,
            inZone: inZone,
            shouldWarn: overspeed && inZone
        };
    }

    // Prevents duplicate alerts during one approach.
    // Re-arms only after moving beyond the warning zone + reset buffer.
    function createAlertManager() {
        var fired = Object.create(null);

        return {
            decide: function (pointId, distanceM, zoneM, shouldFire) {
                if (pointId === null || pointId === undefined) {
                    return false;
                }

                if (!Number.isFinite(Number(distanceM)) ||
                    !Number.isFinite(Number(zoneM))) {
                    return false;
                }

                var id = String(pointId);
                var distance = Number(distanceM);
                var zone = Number(zoneM);

                if (fired[id]) {
                    if (distance > zone + RESET_BUFFER_M) {
                        fired[id] = false;
                    }

                    return false;
                }

                if (shouldFire === true) {
                    fired[id] = true;
                    return true;
                }

                return false;
            },

            reset: function () {
                fired = Object.create(null);
            }
        };
    }

    var api = {
        AHEAD_LIMIT_DEG: AHEAD_LIMIT_DEG,
        MIN_TRIGGER_M: MIN_TRIGGER_M,
        REACTION_SECONDS: REACTION_SECONDS,
        RESET_BUFFER_M: RESET_BUFFER_M,
        PASSED_RADIUS_M: PASSED_RADIUS_M,
        warningZoneM: warningZoneM,
        nextPointAhead: nextPointAhead,
        evaluate: evaluate,
        createAlertManager: createAlertManager
    };

    global.SafeRouteWarnings = api;

    if (typeof module !== "undefined" && module.exports) {
        module.exports = api;
    }

})(typeof window !== "undefined" ? window : globalThis);
