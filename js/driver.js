
// SafeRoute - driver page controller and reusable live-monitor panel.
// Member B scope (js/driver.js). Browser-only.
// The same monitor block is embedded by driver.html and dashboard.html.

(function (global) {
    "use strict";

    async function loadRiskPoints() {
        var response = await fetch("./data/risk_points.json");

        if (!response.ok) {
            throw new Error("Could not load risk_points.json");
        }

        var data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Risk points data must be an array.");
        }

        return data;
    }

    function speak(text) {
        if (!global.speechSynthesis ||
            typeof global.SpeechSynthesisUtterance !== "function") {
            return;
        }

        var utter = new global.SpeechSynthesisUtterance(text);
        utter.rate = 1;

        global.speechSynthesis.cancel();
        global.speechSynthesis.speak(utter);
    }

    function fmt(value, digits) {
        if (value === null || value === undefined ||
            !Number.isFinite(Number(value))) {
            return "--";
        }

        return Number(value).toFixed(digits === undefined ? 0 : digits);
    }

    function createMonitor(root) {
        if (!root) {
            throw new Error("Monitor root element was not provided.");
        }

        var el = function (id) {
            return root.querySelector("#" + id);
        };

        var ui = {
            mode: el("sr-mode"),
            start: el("sr-start"),
            stop: el("sr-stop"),
            speedRange: el("sr-speedrange"),
            speedOut: el("sr-speedout"),
            voice: el("sr-voice"),
            normalBtn: el("sr-normal"),
            overBtn: el("sr-over"),
            speed: el("sr-speed"),
            coords: el("sr-coords"),
            nextLabel: el("sr-nextlabel"),
            nextDist: el("sr-nextdist"),
            nextAdvisory: el("sr-advisory"),
            status: el("sr-status"),
            banner: el("sr-banner"),
            eventStatus: el("sr-eventstatus")
        };

        var geo = global.SafeRouteGeo;
        var warnings = global.SafeRouteWarnings;

        if (!geo || !warnings) {
            throw new Error("Geolocation or warning module is missing.");
        }

        var alerts = warnings.createAlertManager();
        var points = [];
        var sim = null;
        var gps = null;
        var running = false;
        var bannerTimer = null;

        function setText(element, value) {
            if (element) {
                element.textContent = value;
            }
        }

        function setEventStatus(message) {
            setText(ui.eventStatus, message);
        }

        function showWarning(evalResult) {
            if (!ui.banner) return;

            ui.banner.textContent =
                "OVERSPEED WARNING: slow to " +
                evalResult.point.advisory_speed_kmh +
                " km/h for " +
                evalResult.point.label +
                " (" +
                Math.round(evalResult.distanceM) +
                " m ahead).";

            ui.banner.classList.add("visible");

            if (bannerTimer !== null) {
                global.clearTimeout(bannerTimer);
            }

            bannerTimer = global.setTimeout(function () {
                ui.banner.classList.remove("visible");
                bannerTimer = null;
            }, 6000);
        }

        async function saveWarningEvent(evalResult, position) {
            if (!global.SafeRouteDB) {
                setEventStatus("Database unavailable.");
                return;
            }

            setEventStatus("Saving test event to Supabase...");

            try {
                var result = await global.SafeRouteDB.insertSpeedEvent({
                    risk_point_id: evalResult.point.id,
                    event_time: new Date().toISOString(),
                    speed_at_warning_kmh: position.speedKmh,
                    advisory_speed_kmh:
                        Number(evalResult.point.advisory_speed_kmh),
                    distance_at_warning_m: evalResult.distanceM,
                    speed_near_point_kmh: null,
                    test_mode: true
                });

                if (result && result.error) {
                    setEventStatus(
                        "Database insert failed: " +
                        result.error.message
                    );
                    return;
                }

                if (result && result.skipped) {
                    setEventStatus("Duplicate insert skipped.");
                    return;
                }

                setEventStatus(
                    "Test event saved to Supabase (test_mode = true)."
                );

                // Refresh the dashboard only after successful insertion.
                if (typeof global.SafeRouteOnEventSaved === "function") {
                    global.SafeRouteOnEventSaved();
                }

            } catch (err) {
                setEventStatus(
                    "Database insert failed: " +
                    (err.message || "Unknown error")
                );
            }
        }

        function onPosition(position, finished) {
            if (!position) return;

            setText(
                ui.coords,
                fmt(position.latitude, 5) + ", " +
                fmt(position.longitude, 5)
            );

            setText(
                ui.speed,
                position.speedKmh === null ||
                position.speedKmh === undefined
                    ? "GPS speed unavailable"
                    : fmt(position.speedKmh) + " km/h"
            );

            var result = warnings.evaluate(position, points);

            if (!result) {
                setText(ui.nextLabel, "--");
                setText(ui.nextDist, "--");
                setText(ui.nextAdvisory, "--");
                setText(ui.status, "No risk points loaded.");
                return;
            }

            setText(
                ui.nextLabel,
                result.point.label + " (" + result.point.type + ")"
            );

            setText(
                ui.nextDist,
                result.behind
                    ? "No point ahead; nearest is behind"
                    : Math.round(result.distanceM) + " m"
            );

            setText(
                ui.nextAdvisory,
                result.point.advisory_speed_kmh + " km/h"
            );

            if (!result.speedKnown) {
                setText(
                    ui.status,
                    "GPS speed unavailable; warning checks paused."
                );
            } else if (result.behind) {
                setText(
                    ui.status,
                    "Nearest risk point is behind the vehicle."
                );
            } else if (result.overspeed && result.inZone) {
                setText(
                    ui.status,
                    "Overspeed warning active for " +
                    result.point.id + "."
                );
            } else if (result.overspeed) {
                setText(
                    ui.status,
                    "Above the advisory speed: slow down before " +
                    result.point.id + "."
                );
            } else {
                setText(
                    ui.status,
                    "Speed is at or below the experimental advisory value."
                );
            }

            if (finished) {
                setText(
                    ui.status,
                    "Simulation finished (route end reached)."
                );
            }

            // Always call decide(), including when outside the warning zone.
            // This allows the alert manager to re-arm after the vehicle
            // has moved sufficiently far away from the risk point.
            var shouldFire = alerts.decide(
                result.point.id,
                result.distanceM,
                result.zoneM,
                result.shouldWarn
            );

            if (shouldFire) {
                showWarning(result);

                if (ui.voice && ui.voice.checked) {
                    speak(
                        "Overspeed warning. Advisory speed " +
                        result.point.advisory_speed_kmh +
                        " kilometres per hour ahead."
                    );
                }

                saveWarningEvent(result, position);
            }
        }

        function applySpeed(kmh) {
            var value = Math.round(Number(kmh));

            if (!Number.isFinite(value) || value <= 0) {
                return;
            }

            if (ui.speedRange) {
                ui.speedRange.value = value;
            }

            setText(ui.speedOut, value + " km/h");

            if (sim) {
                sim.setSpeed(value);
            }
        }

        function startSources() {
            try {
                if (ui.mode && ui.mode.value === "gps") {
                    gps = new geo.GpsSource(
                        onPosition,
                        function (message) {
                            setText(ui.status, message);
                        }
                    );

                    gps.start();
                } else {
                    sim = new geo.Simulation(points, onPosition);

                    applySpeed(
                        ui.speedRange ? ui.speedRange.value : 40
                    );

                    sim.start();
                }

                running = true;

            } catch (err) {
                stopSources();

                setText(
                    ui.status,
                    "Could not start monitoring: " +
                    (err.message || "Unknown error")
                );
            }
        }

        function stopSources() {
            if (sim) {
                sim.stop();
                sim = null;
            }

            if (gps) {
                gps.stop();
                gps = null;
            }

            running = false;
        }

        if (ui.start) {
            ui.start.addEventListener("click", function () {
                if (running) return;

                if (points.length === 0) {
                    setText(
                        ui.status,
                        "No risk points available. Cannot start monitoring."
                    );
                    return;
                }

                alerts.reset();
                startSources();

                if (running) {
                    setText(
                        ui.status,
                        ui.mode && ui.mode.value === "gps"
                            ? "Waiting for GPS updates..."
                            : "Simulation running (labelled test data)."
                    );
                }
            });
        }

        if (ui.stop) {
            ui.stop.addEventListener("click", function () {
                stopSources();
                setText(ui.status, "Stopped.");
            });
        }

        if (ui.speedRange) {
            ui.speedRange.addEventListener("input", function () {
                applySpeed(ui.speedRange.value);
            });
        }

        if (ui.normalBtn) {
            ui.normalBtn.addEventListener("click", function () {
                applySpeed(25);
            });
        }

        if (ui.overBtn) {
            ui.overBtn.addEventListener("click", function () {
                applySpeed(70);
            });
        }

        loadRiskPoints()
            .then(function (loaded) {
                points = loaded;

                setText(
                    ui.status,
                    "Loaded " + points.length +
                    " unverified candidate points from " +
                    "data/risk_points.json. Press Start."
                );
            })
            .catch(function (err) {
                setText(
                    ui.status,
                    "Could not load risk points: " +
                    (err.message || "Unknown error")
                );
            });

        return {
            stop: stopSources,

            getPoints: function () {
                return points;
            }
        };
    }

    global.SafeRouteDriver = {
        loadRiskPoints: loadRiskPoints,
        createMonitor: createMonitor,
        speak: speak
    };

})(window);
