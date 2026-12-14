
async function testConnection() {
    const status = document.getElementById("status");

    const { data, error } = await window.db
        .from("risk_points")
        .select("*")
        .eq("verified", true);

    if (error) {
        status.textContent = "Database error: " + error.message;
        console.error(error);
        return;
    }

    status.textContent = "Database connected! Risk points: " + data.length;
    console.log(data);
}

testConnection();
