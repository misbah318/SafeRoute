// SafeRoute - Supabase Database Connection

const SUPABASE_URL = "https://cjesqpahhjmashumtszq.supabase.co";

const SUPABASE_KEY = "sb_publishable_LlDBU9caV6D5ag_fdEzYQA_qogov4d5";

// Create Supabase connection
const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

// Make database available to other JS files
window.db = db;

console.log("SafeRoute database connected!");