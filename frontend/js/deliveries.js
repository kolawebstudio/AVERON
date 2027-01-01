const API_URL = "http://127.0.0.1:8000";

const deliveriesList = document.getElementById("deliveriesList");
const deliverySearch = document.getElementById("deliverySearch");
const statusFilter = document.getElementById("statusFilter");
let allDeliveries = [];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#039;"
    })[char]);
}

function formatDate(value) {
    if (!value) return "Not available";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "Not available"
        : date.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
}

function statusClass(status) {
    return ({
        "Processing": "status-processing",
        "Ready for Dispatch": "status-ready",
        "Dispatched": "status-dispatched",
        "Delivered": "status-delivered",
        "Cancelled": "status-cancelled"
    })[status] || "status-neutral";
}

function updateStatistics(deliveries) {
    document.getElementById("totalDeliveries").textContent = deliveries.length;
    document.getElementById("processingDeliveries").textContent =
        deliveries.filter(item => item.status === "Processing").length;
    document.getElementById("dispatchedDeliveries").textContent =
        deliveries.filter(item => item.status === "Dispatched").length;
    document.getElementById("completedDeliveries").textContent =
        deliveries.filter(item => item.status === "Delivered").length;
}

function renderDeliveries() {
    const search = deliverySearch.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filtered = allDeliveries.filter(delivery => {
        const searchable = [
            delivery.tracking_number, delivery.order_reference,
            delivery.recipient_name, delivery.recipient_phone,
            delivery.address, delivery.city, delivery.state
        ].join(" ").toLowerCase();

        return searchable.includes(search) &&
            (selectedStatus === "All" || delivery.status === selectedStatus);
    });

    const count = document.getElementById("deliveryCount");
    count.textContent = `${filtered.length} of ${allDeliveries.length} deliveries`;

    if (!filtered.length) {
        deliveriesList.innerHTML = `
            <div class="empty-state delivery-empty">
                <h3>${allDeliveries.length ? "No matching deliveries" : "No deliveries yet"}</h3>
                <p>${allDeliveries.length
                    ? "Try another search term or status."
                    : "Create a delivery from an order's details page."}</p>
                ${!allDeliveries.length ? '<a class="primary-button" href="orders.html">View orders</a>' : ""}
            </div>`;
        return;
    }

    deliveriesList.innerHTML = filtered.map(delivery => {
        const destination = [delivery.city, delivery.state].filter(Boolean).join(", ");
        return `
        <article class="delivery-card">
            <div class="delivery-card-top">
                <div>
                    <p class="delivery-kicker">TRACKING NUMBER</p>
                    <h3 class="tracking-code">${escapeHTML(delivery.tracking_number)}</h3>
                    <p class="delivery-order-ref">Order ${escapeHTML(delivery.order_reference || "—")}</p>
                </div>
                <span class="status-pill ${statusClass(delivery.status)}">${escapeHTML(delivery.status)}</span>
            </div>
            <div class="delivery-card-details">
                <div><span>Recipient</span><strong>${escapeHTML(delivery.recipient_name)}</strong></div>
                <div><span>Phone</span><strong>${escapeHTML(delivery.recipient_phone)}</strong></div>
                <div><span>Destination</span><strong>${escapeHTML(destination || delivery.address || "Not provided")}</strong></div>
                <div><span>Created</span><strong>${escapeHTML(formatDate(delivery.created_at))}</strong></div>
            </div>
            <div class="delivery-card-actions">
                <a class="primary-button" href="order-details.html?id=${encodeURIComponent(delivery.order_id)}">Manage delivery</a>
                <a class="secondary-button" href="tracking.html?tracking=${encodeURIComponent(delivery.tracking_number)}" target="_blank" rel="noopener">Public tracking page</a>
            </div>
        </article>`;
    }).join("");
}

async function loadDeliveries() {
    deliveriesList.innerHTML = '<p class="loading-message">Loading deliveries…</p>';
    try {
        const response = await fetch(`${API_URL}/deliveries`);
        if (!response.ok) throw new Error(`Server returned ${response.status}.`);
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Unexpected delivery data received.");
        allDeliveries = data;
        updateStatistics(allDeliveries);
        renderDeliveries();
    } catch (error) {
        deliveriesList.innerHTML = `
            <div class="empty-state">
                <h3>Could not load deliveries</h3>
                <p>${escapeHTML(error.message)} Check that the AVERON API is running, then refresh.</p>
                <button class="primary-button" id="retryDeliveries">Try again</button>
            </div>`;
        document.getElementById("retryDeliveries").addEventListener("click", loadDeliveries);
    }
}

deliverySearch.addEventListener("input", renderDeliveries);
statusFilter.addEventListener("change", renderDeliveries);
loadDeliveries();
