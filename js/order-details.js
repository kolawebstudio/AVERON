
const API_URL = "http://127.0.0.1:8000";
const params = new URLSearchParams(window.location.search);
const orderId = params.get("id");

const orderDetails = document.getElementById("orderDetails");
const paymentHistory = document.getElementById("paymentHistory");
const deliveryInformation = document.getElementById("deliveryInformation");
const deliveryForm = document.getElementById("deliveryForm");
const deliveryFormContainer = document.getElementById("deliveryFormContainer");
const deliveryMessage = document.getElementById("deliveryMessage");

const statuses = [
    "Processing",
    "Ready for Dispatch",
    "Dispatched",
    "Delivered",
    "Cancelled"
];

function money(value) {
    return Number(value || 0).toLocaleString("en-NG", {
        style: "currency",
        currency: "NGN"
    });
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? "Not available"
        : date.toLocaleString("en-NG", {
            dateStyle: "medium",
            timeStyle: "short"
        });
}

function setMessage(element, message, type = "") {
    element.textContent = message;
    element.className = type
        ? `form-message ${type}`
        : "form-message";
}

async function readResponse(response) {
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.detail || `Request failed (${response.status}).`
        );
    }

    return data;
}

async function loadOrder() {
    if (!orderId || !/^\d+$/.test(orderId)) {
        orderDetails.textContent = "Invalid order ID.";
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/orders/${encodeURIComponent(orderId)}`
        );

        const order = await readResponse(response);

        document.title = `AVERON | ${order.order_reference}`;

        const itemAmount = Number(order.amount || 0);
        const deliveryFee = Number(order.delivery_fee || 0);

        const totalPayable = order.total_amount != null
            ? Number(order.total_amount)
            : itemAmount + deliveryFee;

        const amountPaid = Number(order.amount_paid || 0);

        const outstanding = Math.max(
            0,
            totalPayable - amountPaid
        );

        orderDetails.innerHTML = `
            <div class="detail-panel">
                <div class="detail-panel-heading">
                    <div>
                        <p class="eyebrow">ORDER REFERENCE</p>
                        <h2>${escapeHTML(order.order_reference)}</h2>
                    </div>

                    <span class="status-pill status-neutral">
                        ${escapeHTML(order.status)}
                    </span>
                </div>

                <div class="detail-grid">
                    <div>
                        <span>Customer</span>
                        <strong>${escapeHTML(order.customer_name)}</strong>
                    </div>

                    <div>
                        <span>Email</span>
                        <strong>${escapeHTML(order.customer_email || "Not provided")}</strong>
                    </div>

                    <div>
                        <span>Phone</span>
                        <strong>${escapeHTML(order.customer_phone || "Not provided")}</strong>
                    </div>

                    <div>
                        <span>Item / description</span>
                        <strong>${escapeHTML(order.description)}</strong>
                    </div>

                    <div>
                        <span>Item amount</span>
                        <strong>${money(itemAmount)}</strong>
                    </div>

                    <div>
                        <span>Delivery fee</span>
                        <strong>${money(deliveryFee)}</strong>
                    </div>

                    <div>
                        <span>Total payable</span>
                        <strong>${money(totalPayable)}</strong>
                    </div>

                    <div>
                        <span>Recorded paid</span>
                        <strong>${money(amountPaid)}</strong>
                    </div>

                    <div>
                        <span>Outstanding balance</span>
                        <strong>${money(outstanding)}</strong>
                    </div>
                </div>
            </div>
        `;

        renderPayments(order.payments || []);

        await loadDelivery();

    } catch (error) {
        orderDetails.textContent = error.message;
    }
}

function renderPayments(payments) {
    if (!payments.length) {
        paymentHistory.innerHTML = `
            <div class="empty-state">
                <h3>No payments recorded</h3>
                <p>Payment records linked to this order will appear here.</p>
            </div>
        `;
        return;
    }

    paymentHistory.innerHTML = payments.map(payment => `
        <article class="history-card">
            <div>
                <strong>${escapeHTML(payment.payment_reference)}</strong>
                <span>${escapeHTML(formatDate(payment.created_at))}</span>
                <span>Order amount: ${money(payment.amount)}</span>
                <span>AVERON fee: ${money(payment.averon_fee)}</span>
                <span>
                    Customer total:
                    ${money(payment.customer_total ?? payment.amount)}
                </span>
            </div>

            <div>
                <strong>${money(payment.amount)}</strong>
                <span class="status-pill status-neutral">
                    ${escapeHTML(payment.status)}
                </span>
            </div>
        </article>
    `).join("");
}

async function loadDelivery() {
    try {
        const response = await fetch(
            `${API_URL}/orders/${encodeURIComponent(orderId)}/delivery`
        );

        if (response.status === 404) {
            deliveryInformation.innerHTML = `
                <div class="empty-state">
                    <h3>No delivery created</h3>
                    <p>Create a delivery record for this order below.</p>
                </div>
            `;

            deliveryFormContainer.style.display = "block";
            return;
        }

        const delivery = await readResponse(response);

        deliveryFormContainer.style.display = "none";

        const historyHTML = (delivery.history || []).length
            ? delivery.history.map(item => `
                <div class="timeline-item">
                    <span class="timeline-dot"></span>
                    <div>
                        <strong>${escapeHTML(item.status)}</strong>
                        <p>${escapeHTML(item.note || "Status updated")}</p>
                        <small>${escapeHTML(formatDate(item.created_at))}</small>
                    </div>
                </div>
            `).join("")
            : "<p>No status history available.</p>";

        deliveryInformation.innerHTML = `
            <div class="detail-panel">
                <div class="detail-panel-heading">
                    <div>
                        <p class="eyebrow">TRACKING NUMBER</p>
                        <h2 class="tracking-code">
                            ${escapeHTML(delivery.tracking_number)}
                        </h2>
                    </div>

                    <span class="status-pill status-neutral">
                        ${escapeHTML(delivery.status)}
                    </span>
                </div>

                <div class="delivery-card-actions">
                    <a class="secondary-button"
                       target="_blank"
                       rel="noopener"
                       href="tracking.html?tracking=${encodeURIComponent(delivery.tracking_number)}">
                        Open public tracking page
                    </a>

                    <button type="button"
                            class="secondary-button"
                            id="copyTrackingButton">
                        Copy tracking number
                    </button>
                </div>

                <div class="detail-grid">
                    <div>
                        <span>Recipient</span>
                        <strong>${escapeHTML(delivery.recipient_name)}</strong>
                    </div>

                    <div>
                        <span>Phone</span>
                        <strong>${escapeHTML(delivery.recipient_phone)}</strong>
                    </div>

                    <div class="detail-grid-wide">
                        <span>Full destination (admin view)</span>
                        <strong>${escapeHTML(delivery.address)}</strong>
                    </div>

                    <div>
                        <span>City</span>
                        <strong>${escapeHTML(delivery.city || "Not provided")}</strong>
                    </div>

                    <div>
                        <span>State</span>
                        <strong>${escapeHTML(delivery.state || "Not provided")}</strong>
                    </div>

                    <div class="detail-grid-wide">
                        <span>Delivery instructions</span>
                        <strong>${escapeHTML(delivery.notes || "None")}</strong>
                    </div>
                </div>

                <div class="section-subheading">
                    <h3>Update delivery</h3>
                    <p>Change recipient details or record the latest fulfilment status.</p>
                </div>

                <form id="updateDeliveryForm" class="delivery-edit-form">
                    <div class="form-group">
                        <label for="editRecipientName">Recipient name</label>
                        <input id="editRecipientName" maxlength="150" required
                               value="${escapeHTML(delivery.recipient_name)}" />
                    </div>

                    <div class="form-group">
                        <label for="editRecipientPhone">Recipient phone</label>
                        <input id="editRecipientPhone" maxlength="30" required
                               value="${escapeHTML(delivery.recipient_phone)}" />
                    </div>

                    <div class="form-group">
                        <label for="editAddress">Address</label>
                        <textarea id="editAddress" minlength="5" required>${escapeHTML(delivery.address)}</textarea>
                    </div>

                    <div class="form-group">
                        <label for="editCity">City</label>
                        <input id="editCity" value="${escapeHTML(delivery.city || "")}" />
                    </div>

                    <div class="form-group">
                        <label for="editState">State</label>
                        <input id="editState" value="${escapeHTML(delivery.state || "")}" />
                    </div>

                    <div class="form-group">
                        <label for="editNotes">Delivery instructions</label>
                        <textarea id="editNotes">${escapeHTML(delivery.notes || "")}</textarea>
                    </div>

                    <div class="form-group">
                        <label for="deliveryStatus">Delivery status</label>
                        <select id="deliveryStatus">
                            ${statuses.map(status => `
                                <option value="${status}"
                                    ${delivery.status === status ? "selected" : ""}>
                                    ${status}
                                </option>
                            `).join("")}
                        </select>
                    </div>

                    <div class="form-group">
                        <label for="historyNote">Status update note (optional)</label>
                        <input id="historyNote" maxlength="500"
                               placeholder="e.g. Collected by delivery rider" />
                    </div>

                    <div class="form-actions">
                        <button type="submit"
                                class="primary-button"
                                id="updateDeliveryButton">
                            Save changes
                        </button>

                        <p id="statusMessage" role="status" aria-live="polite"></p>
                    </div>
                </form>

                <div class="section-subheading">
                    <h3>Delivery history</h3>
                </div>

                <div class="delivery-timeline">${historyHTML}</div>
            </div>
        `;

        document.getElementById("updateDeliveryForm")
            .addEventListener("submit", updateDelivery);

        document.getElementById("copyTrackingButton")
            .addEventListener("click", async () => {
                try {
                    await navigator.clipboard.writeText(
                        delivery.tracking_number
                    );

                    document.getElementById("copyTrackingButton").textContent =
                        "Copied";

                } catch {
                    document.getElementById("copyTrackingButton").textContent =
                        "Copy unavailable";
                }
            });

    } catch (error) {
        deliveryInformation.textContent = error.message;
    }
}

async function updateDelivery(event) {
    event.preventDefault();

    const button = document.getElementById("updateDeliveryButton");
    const message = document.getElementById("statusMessage");

    const payload = {
        recipient_name: document.getElementById("editRecipientName").value.trim(),
        recipient_phone: document.getElementById("editRecipientPhone").value.trim(),
        address: document.getElementById("editAddress").value.trim(),
        city: document.getElementById("editCity").value.trim() || null,
        state: document.getElementById("editState").value.trim() || null,
        notes: document.getElementById("editNotes").value.trim() || null,
        status: document.getElementById("deliveryStatus").value,
        history_note: document.getElementById("historyNote").value.trim() || null
    };

    button.disabled = true;
    button.textContent = "Saving…";

    setMessage(message, "Saving delivery changes…");

    try {
        const current = await readResponse(
            await fetch(
                `${API_URL}/orders/${encodeURIComponent(orderId)}/delivery`
            )
        );

        await readResponse(
            await fetch(`${API_URL}/deliveries/${current.id}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            })
        );

        await loadDelivery();

        setMessage(
            message,
            "Delivery updated successfully.",
            "success"
        );

    } catch (error) {
        setMessage(message, error.message, "error");

        button.disabled = false;
        button.textContent = "Save changes";
    }
}

if (deliveryForm) {
    deliveryForm.addEventListener("submit", async event => {
        event.preventDefault();

        const button = document.getElementById("deliveryButton");

        const deliveryData = {
            recipient_name: document.getElementById("recipientName").value.trim(),
            recipient_phone: document.getElementById("recipientPhone").value.trim(),
            address: document.getElementById("deliveryAddress").value.trim(),
            city: document.getElementById("deliveryCity").value.trim() || null,
            state: document.getElementById("deliveryState").value.trim() || null,
            notes: document.getElementById("deliveryNotes").value.trim() || null
        };

        button.disabled = true;
        button.textContent = "Creating delivery…";

        setMessage(deliveryMessage, "Creating delivery…");

        try {
            const result = await readResponse(
                await fetch(
                    `${API_URL}/orders/${encodeURIComponent(orderId)}/delivery`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(deliveryData)
                    }
                )
            );

            deliveryForm.reset();

            setMessage(
                deliveryMessage,
                `Delivery created. Tracking number: ${result.tracking_number}`,
                "success"
            );

            await loadDelivery();

        } catch (error) {
            setMessage(deliveryMessage, error.message, "error");

        } finally {
            button.disabled = false;
            button.textContent = "Create Delivery";
        }
    });
}

loadOrder();
