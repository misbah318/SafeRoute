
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
}

loadDashboard();
