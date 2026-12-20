// SafeRoute - Supabase database connection and shared event-insert helper.
// Member C scope (js/supabase.js). Browser-only.

const SUPABASE_URL = "https://cjesqpahhjmashumtszq.supabase.co";

const SUPABASE_KEY = "sb_publishable_LlDBU9caV6D5ag_fdEzYQA_qogov4d5";

// Create Supabase connection
const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Make database available to other JS files
window.db = db;

// Shared read/write helpers used by the driver page and the dashboard.
// RLS on speed_events only allows anonymous inserts with test_mode = true,
// so every event this prototype stores is written with test_mode = true.
window.SafeRouteDB = {

    // Insert one overspeed warning event. Returns { data, error }.
    // Guards against duplicate inserts for the same warning: while a previous
    // insert for the same risk point is still in flight, new calls are skipped.
    _inFlight: {},

    insertSpeedEvent: async function (event) {
        var key = String(event.risk_point_id || "") + "|" + String(event.event_time || "");
        if (this._inFlight[key]) return { data: null, error: null, skipped: true };
        this._inFlight[key] = true;
        try {
            var row = {
                risk_point_id: event.risk_point_id,
                event_time: event.event_time || new Date().toISOString(),
                speed_at_warning_kmh: event.speed_at_warning_kmh,
                advisory_speed_kmh: event.advisory_speed_kmh,
                distance_at_warning_m: Math.round(event.distance_at_warning_m),
                speed_near_point_kmh: event.speed_near_point_kmh || null,
                test_mode: true // RLS requires true for anonymous inserts.
            };
            var result = await window.db.from("speed_events").insert(row);
            return result;
        } finally {
            delete this._inFlight[key];
        }
    },

    // Verified risk points readable by anonymous users under current RLS.
    fetchVerifiedRiskPoints: async function () {
        return await window.db.from("risk_points")
            .select("id,type,label,latitude,longitude,advisory_speed_kmh,verified")
            .eq("verified", true);
    },

    // Recent warning events, newest first.
    fetchRecentEvents: async function (limit) {
        return await window.db.from("speed_events")
            .select("id,risk_point_id,event_time,speed_at_warning_kmh,advisory_speed_kmh,distance_at_warning_m,speed_near_point_kmh,test_mode")
            .order("event_time", { ascending: false })
            .limit(limit || 10);
    },

    // Exact counts for the dashboard cards.
    fetchCounts: async function () {
        var risk = await window.db.from("risk_points")
            .select("id", { count: "exact", head: true })
            .eq("verified", true);
        var events = await window.db.from("speed_events")
            .select("id", { count: "exact", head: true })
            .eq("test_mode", true);
        return { risk: risk, events: events };
    }
};

console.log("SafeRoute database connected!");
