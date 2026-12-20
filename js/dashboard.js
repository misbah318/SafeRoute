// SafeRoute - dashboard map, analytics and database display.

(function (global) {
    "use strict";

    var pointLabels = {};
    var map = null;
    var charts = {};

    function setStatus(message) {
        var element = document.getElementById("status");
        if (element) element.textContent = message;
    }

    function setCard(id, value) {
        var element = document.getElementById(id);
        if (element) element.textContent = value;
    }

    function escapeHTML(value) {
        return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            }[char];
        });
    }

    function mergePoints(dbRows, candidates) {
        var byId = {};
        var merged = [];

        (dbRows || []).forEach(function (row) {
            var point = Object.assign({}, row);
            point._source = "Supabase database";
            byId[point.id] = true;
            merged.push(point);
        });

        (candidates || []).forEach(function (candidate) {
            if (byId[candidate.id]) return;

            var point = Object.assign({}, candidate);
            point._source = "Local candidate file";
            merged.push(point);
        });

        merged.forEach(function (point) {
            pointLabels[point.id] = point.label || point.id;
        });

        return merged;
    }

    async function loadCandidates() {
        var response = await fetch("./data/risk_points.json");

        if (!response.ok) {
            throw new Error("Could not load risk_points.json");
        }

        return await response.json();
    }

    async function loadRoads() {
        var response = await fetch("./data/osm_roads.json");

        if (!response.ok) {
            throw new Error("Could not load osm_roads.json");
        }

        var data = await response.json();

        // Your file uses the Overpass API format: { elements: [...] }
        return Array.isArray(data.elements) ? data.elements : [];
    }

    function drawRoads(roads, bounds) {
        var roadCount = 0;

        roads.forEach(function (road) {
            if (!road.geometry || road.geometry.length < 2) return;

            var coordinates = road.geometry
                .filter(function (point) {
                    return Number.isFinite(point.lat) && Number.isFinite(point.lon);
                })
                .map(function (point) {
                    return [point.lat, point.lon];
                });

            if (coordinates.length < 2) return;

            var roadType = road.tags && road.tags.highway;
            var isMajorRoad = [
                "primary", "secondary", "trunk",
                "primary_link", "secondary_link"
            ].indexOf(roadType) !== -1;

            // Wide transparent underlay creates the neon glow.
            L.polyline(coordinates, {
                color: isMajorRoad ? "#00f5ff" : "#087cff",
                weight: isMajorRoad ? 10 : 7,
                opacity: 0.13,
                lineCap: "round",
                lineJoin: "round",
                interactive: false
            }).addTo(map);

            // Bright central road line.
            var core = L.polyline(coordinates, {
                color: isMajorRoad ? "#5cffff" : "#28aaff",
                weight: isMajorRoad ? 2.5 : 1.5,
                opacity: isMajorRoad ? 0.95 : 0.65,
                lineCap: "round",
                lineJoin: "round"
            }).addTo(map);

            if (road.tags && road.tags.name) {
                core.bindTooltip(escapeHTML(road.tags.name), {
                    sticky: true,
                    className: "road-tooltip"
                });
            }

            coordinates.forEach(function (coordinate) {
                bounds.extend(coordinate);
            });

            roadCount++;
        });

        return roadCount;
    }

    function drawRiskMarkers(points, bounds) {
        points.forEach(function (point) {
            var latitude = Number(point.latitude);
            var longitude = Number(point.longitude);

            if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

            var verified = point.verified === true;
            var color = verified ? "#39ff88" : "#ffad42";

            var marker = L.circleMarker([latitude, longitude], {
                radius: 8,
                color: color,
                weight: 2,
                opacity: 1,
                fillColor: color,
                fillOpacity: 0.85
            }).addTo(map);

            var popup = [
                "<b>" + escapeHTML(point.label || point.id) + "</b>",
                "Type: " + escapeHTML(point.type),
                "Advisory value: " + escapeHTML(point.advisory_speed_kmh) + " km/h",
                "Status: " + (verified ? "Verified" : "Unverified candidate"),
                "Source: " + escapeHTML(point._source),
                "<small>Experimental advisory value, not a legal speed limit.</small>"
            ].join("<br>");

            marker.bindPopup(popup);
            bounds.extend([latitude, longitude]);
        });
    }

    async function drawMap(points) {
        if (map) {
            map.remove();
            map = null;
        }

        map = L.map("map", {
            zoomControl: true,
            preferCanvas: true
        }).setView([17.595, 78.571], 13);

        L.tileLayer(
            "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
            {
                attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
                subdomains: "abcd",
                maxZoom: 20
            }
        ).addTo(map);

        var bounds = L.latLngBounds([]);
        var roads = [];

        try {
            roads = await loadRoads();
        } catch (error) {
            console.error("Road data could not be loaded:", error);
        }

        var roadCount = drawRoads(roads, bounds);
        drawRiskMarkers(points, bounds);

        if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [25, 25], maxZoom: 15 });
        }

        setTimeout(function () {
            map.invalidateSize();
        }, 150);

        return roadCount;
    }

    async function loadCounts() {
        var counts = await global.SafeRouteDB.fetchCounts();

        if (counts.risk.error) throw counts.risk.error;
        if (counts.events.error) throw counts.events.error;

        setCard("riskCount", counts.risk.count ?? 0);
        setCard("eventCount", counts.events.count ?? 0);
    }

    function destroyChart(name) {
        if (charts[name]) {
            charts[name].destroy();
            charts[name] = null;
        }
    }

    function chartDefaults() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: "index"
            },
            plugins: {
                legend: {
                    labels: {
                        color: "#a9bdd3",
                        usePointStyle: true,
                        padding: 18
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: "#8295ad" },
                    grid: { color: "rgba(130,149,173,0.10)" }
                },
                y: {
                    beginAtZero: true,
                    ticks: { color: "#8295ad", precision: 0 },
                    grid: { color: "rgba(130,149,173,0.10)" }
                }
            }
        };
    }

    function showNoChartData(canvasId, message) {
        var canvas = document.getElementById(canvasId);
        if (!canvas) return;

        var parent = canvas.parentElement;
        var existing = parent.querySelector(".chart-empty");

        if (!existing) {
            existing = document.createElement("div");
            existing.className = "chart-empty";
            parent.appendChild(existing);
        }

        existing.textContent = message;
    }

    function clearNoChartData(canvasId) {
        var canvas = document.getElementById(canvasId);
        if (!canvas) return;

        var existing = canvas.parentElement.querySelector(".chart-empty");
        if (existing) existing.remove();
    }

    function drawSpeedChart(events) {
        destroyChart("speed");
        clearNoChartData("speedChart");

        var rows = events
            .filter(function (row) {
                return Number.isFinite(Number(row.speed_at_warning_kmh)) &&
                    Number.isFinite(Number(row.advisory_speed_kmh));
            })
            .slice()
            .reverse();

        if (!rows.length) {
            showNoChartData("speedChart", "No recorded speed warning data yet.");
            return;
        }

        var labels = rows.map(function (row, index) {
            return "Event " + (index + 1);
        });

        charts.speed = new Chart(document.getElementById("speedChart"), {
            type: "line",
            data: {
                labels: labels,
                datasets: [
                    {
                        label: "Speed at warning (km/h)",
                        data: rows.map(function (row) {
                            return Number(row.speed_at_warning_kmh);
                        }),
                        borderColor: "#00e5ff",
                        backgroundColor: "rgba(0,229,255,0.12)",
                        pointBackgroundColor: "#00e5ff",
                        borderWidth: 2,
                        tension: 0.35
                    },
                    {
                        label: "Advisory value (km/h)",
                        data: rows.map(function (row) {
                            return Number(row.advisory_speed_kmh);
                        }),
                        borderColor: "#ffad42",
                        backgroundColor: "rgba(255,173,66,0.10)",
                        pointBackgroundColor: "#ffad42",
                        borderWidth: 2,
                        borderDash: [6, 5],
                        tension: 0
                    }
                ]
            },
            options: chartDefaults()
        });
    }

    function drawWarningChart(events) {
        destroyChart("warnings");
        clearNoChartData("warningChart");

        if (!events.length) {
            showNoChartData("warningChart", "No warning events recorded yet.");
            return;
        }

        var counts = {};

        events.forEach(function (row) {
            var date = new Date(row.event_time);

            if (Number.isNaN(date.getTime())) return;

            var key = date.toLocaleDateString();
            counts[key] = (counts[key] || 0) + 1;
        });

        var labels = Object.keys(counts).reverse();
        var values = labels.map(function (label) {
            return counts[label];
        });

        charts.warnings = new Chart(document.getElementById("warningChart"), {
            type: "line",
            data: {
                labels: labels,
                datasets: [{
                    label: "Warning events",
                    data: values,
                    borderColor: "#b58cff",
                    backgroundColor: "rgba(181,140,255,0.16)",
                    pointBackgroundColor: "#d1b8ff",
                    borderWidth: 2,
                    fill: true,
                    tension: 0.35
                }]
            },
            options: chartDefaults()
        });
    }

    function drawRiskTypeChart(points) {
        destroyChart("riskType");
        clearNoChartData("riskTypeChart");

        if (!points.length) {
            showNoChartData("riskTypeChart", "No risk-point data available.");
            return;
        }

        var counts = {};

        points.forEach(function (point) {
            var type = point.type || "Unspecified";
            counts[type] = (counts[type] || 0) + 1;
        });

        charts.riskType = new Chart(document.getElementById("riskTypeChart"), {
            type: "doughnut",
            data: {
                labels: Object.keys(counts),
                datasets: [{
                    data: Object.values(counts),
                    backgroundColor: [
                        "#00e5ff",
                        "#39ff88",
                        "#a78bfa",
                        "#ffad42",
                        "#ff6384",
                        "#4da3ff"
                    ],
                    borderColor: "#101e31",
                    borderWidth: 3,
                    hoverOffset: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "bottom",
                        labels: {
                            color: "#a9bdd3",
                            padding: 15,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }

    async function loadEvents() {
        var list = document.getElementById("eventList");
        var result = await global.SafeRouteDB.fetchRecentEvents(100);

        if (result.error) throw result.error;

        var rows = result.data || [];

        drawSpeedChart(rows);
        drawWarningChart(rows);

        // Show the latest 10 events in the visible history.
        var recentRows = rows.slice(0, 10);

        if (!recentRows.length) {
            list.innerHTML = "<li>No warning events recorded yet.</li>";
            return;
        }

        list.innerHTML = recentRows.map(function (row) {
            var label = pointLabels[row.risk_point_id] ||
                row.risk_point_id || "(no risk point)";

            var when = new Date(row.event_time).toLocaleString();

            return "<li class='" + (row.test_mode ? "test-mode" : "") + "'>" +
                "<b>" + escapeHTML(label) + "</b> — " +
                escapeHTML(row.speed_at_warning_kmh) + " km/h vs advisory " +
                escapeHTML(row.advisory_speed_kmh) + " km/h, warned " +
                Math.round(Number(row.distance_at_warning_m) || 0) +
                " m before the point<br>" +
                "<small>" + escapeHTML(when) +
                (row.test_mode ? " · test/simulated data" : " · real event") +
                "</small></li>";
        }).join("");
    }

    async function refreshAfterEvent() {
        try {
            await loadCounts();
            await loadEvents();
            setStatus("Dashboard refreshed after a warning event.");
        } catch (error) {
            setStatus("Database refresh error: " + error.message);
        }
    }

    async function loadDashboard() {
        try {
            var dbResult = await global.SafeRouteDB.fetchVerifiedRiskPoints();

            if (dbResult.error) throw dbResult.error;

            var candidates = [];

            try {
                candidates = await loadCandidates();
            } catch (error) {
                console.error("Candidate load error:", error);
            }

            var points = mergePoints(dbResult.data, candidates);

            setCard(
                "candidateCount",
                points.filter(function (point) {
                    return point.verified !== true;
                }).length
            );

            await loadCounts();

            drawRiskTypeChart(points);

            var roadCount = await drawMap(points);

            await loadEvents();

            setStatus(
                "Connected. " + points.length + " risk points and " +
                roadCount + " road paths loaded. Candidates are unverified."
            );

        } catch (error) {
            setStatus("Database error: " + error.message);
            console.error("Dashboard error:", error);

            document.getElementById("eventList").innerHTML =
                "<li>Could not load dashboard data: " +
                escapeHTML(error.message) + "</li>";

            try {
                var candidates = await loadCandidates();
                var points = mergePoints([], candidates);

                setCard("candidateCount", points.length);
                drawRiskTypeChart(points);
                await drawMap(points);
            } catch (mapError) {
                document.getElementById("map").innerText =
                    "Unable to load map data.";
            }
        }
    }

    global.SafeRouteOnEventSaved = refreshAfterEvent;

    global.SafeRouteDriver.createMonitor(
        document.getElementById("sr-monitor")
    );

    loadDashboard();

})(window);