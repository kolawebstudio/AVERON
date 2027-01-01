const API_URL = "http://127.0.0.1:8000";
const trackingForm = document.getElementById("trackingForm");
const trackingInput = document.getElementById("trackingNumber");
const trackingResult = document.getElementById("trackingResult");
const trackButton = document.getElementById("trackButton");

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;",
        '"': "&quot;", "'": "&#039;"
    })[char]);
}

function formatDate(value) {
    if (!value) return "Not available";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Not available" :
        date.toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" });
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

function renderTracking(data) {
    const history = Array.isArray(data.history) ? data.history : [];
    const historyHTML = history.length ? history.map(item => `
        <div class="timeline-item">
            <span class="timeline-dot"></span>
            <div><strong>${escapeHTML(item.status)}</strong><small>${escapeHTML(formatDate(item.created_at))}</small></div>
        </div>`).join("") : "<p>No tracking events have been recorded yet.</p>";

    const destination = [data.city, data.state].filter(Boolean).join(", ") || "Destination details unavailable";
    trackingResult.innerHTML = `
        <article class="tracking-card">
            <div class="tracking-card-heading">
                <div><p class="delivery-kicker">TRACKING NUMBER</p><h2>${escapeHTML(data.tracking_number)}</h2></div>
                <span class="status-pill ${statusClass(data.status)}">${escapeHTML(data.status)}</span>
            </div>
            <p class="tracking-recipient">Hello ${escapeHTML(data.recipient_first_name || "there")}, here is the latest update for your delivery.</p>
            <div class="tracking-progress">
                <div class="tracking-progress-line"><span class="${data.status === "Delivered" ? "is-complete" : ""}"></span></div>
                <div class="tracking-progress-labels"><span>Processing</span><span>Dispatched</span><span>Delivered</span></div>
            </div>
            <div class="detail-grid tracking-detail-grid">
                <div><span>Current status</span><strong>${escapeHTML(data.status)}</strong></div>
                <div><span>Destination area</span><strong>${escapeHTML(destination)}</strong></div>
                <div><span>Created</span><strong>${escapeHTML(formatDate(data.created_at))}</strong></div>
                <div><span>Last updated</span><strong>${escapeHTML(formatDate(data.updated_at))}</strong></div>
            </div>
            <div class="section-subheading"><h3>Tracking history</h3></div>
            <div class="delivery-timeline">${historyHTML}</div>
            <p class="tracking-privacy-note">For privacy, this page does not display the recipient's phone number or full street address.</p>
        </article>`;
}

async function lookupTracking(number) {
    const trackingNumber = number.trim().toUpperCase();
    if (!trackingNumber) return;

    trackButton.disabled = true;
    trackButton.textContent = "Searching…";
    trackingResult.innerHTML = '<p class="loading-message">Looking up your tracking number…</p>';

    try {
        const response = await fetch(`${API_URL}/tracking/${encodeURIComponent(trackingNumber)}`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.detail || "Tracking number not found.");
        renderTracking(data);
        trackingInput.value = trackingNumber;
        const url = new URL(window.location.href);
        url.searchParams.set("tracking", trackingNumber);
        window.history.replaceState({}, "", url);
    } catch (error) {
        trackingResult.innerHTML = `<div class="empty-state tracking-error"><h3>We couldn't find that delivery</h3><p>${escapeHTML(error.message)}</p><p>Check the tracking number and try again.</p></div>`;
    } finally {
        trackButton.disabled = false;
        trackButton.textContent = "Track";
    }
}

trackingForm.addEventListener("submit", event => {
    event.preventDefault();
    lookupTracking(trackingInput.value);
});

const initialTracking = new URLSearchParams(window.location.search).get("tracking");
if (initialTracking) {
    trackingInput.value = initialTracking;
    lookupTracking(initialTracking);
}
