
async function loadDashboard() {
    const status = document.getElementById("status");

    try {
        // Count verified risk points
        const { count: riskCount, error: riskError } = await window.db
            .from("risk_points")
            .select("*", { count: "exact", head: true })
            .eq("verified", true);

        if (riskError) throw riskError;

        // Count test events
        const { count: eventCount, error: eventError } = await window.db
            .from("speed_events")
            .select("*", { count: "exact", head: true })
            .eq("test_mode", true);

        if (eventError) throw eventError;

        document.getElementById("riskCount").textContent = riskCount ?? 0;
        document.getElementById("eventCount").textContent = eventCount ?? 0;

        status.textContent = "Database connected successfully!";

    } catch (error) {
        status.textContent = "Database error: " + error.message;
        console.error(error);
    }

    // Load candidate risk points from the project JSON file
    loadRiskPointMap();
}

async function loadRiskPointMap() {
    const map = L.map("map").setView([17.595, 78.571], 14);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    try {
        const response = await fetch("./data/risk_points.json");

        if (!response.ok) {
            throw new Error("Could not load risk_points.json");
        }

        const points = await response.json();

        points.forEach(point => {
            const marker = L.circleMarker(
                [point.latitude, point.longitude],
                {
                    radius: 8,
                    color: point.verified ? "green" : "orange",
                    fillOpacity: 0.8
                }
            ).addTo(map);

            marker.bindPopup(`
                <b>${point.label}</b><br>
                Type: ${point.type}<br>
                Advisory value: ${point.advisory_speed_kmh} km/h<br>
                Status: ${point.verified ? "Verified" : "Unverified candidate"}<br>
                <small>Experimental advisory value, not a legal speed limit.</small>
            `);
        });

    } catch (error) {
        console.error("Map error:", error);
        document.getElementById("map").innerText =
            "Unable to load risk point locations.";
    }
}

loadDashboard();
