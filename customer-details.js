
const API_URL = "http://127.0.0.1:8000";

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

async function loadCustomer() {
    const params = new URLSearchParams(window.location.search);
    const customerId = params.get("id");
    const ordersList = document.getElementById("customerOrdersList");

    if (!customerId || !/^\d+$/.test(customerId)) {
        ordersList.textContent = "Invalid customer ID.";
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/customers/${encodeURIComponent(customerId)}`
        );

        if (!response.ok) {
            throw new Error("Customer could not be found.");
        }

        const customer = await response.json();

        document.title = `AVERON | ${customer.name}`;

        document.getElementById("customerName").textContent = customer.name;

        document.getElementById("customerContact").textContent =
            `${customer.email || "No email"} · ${customer.phone || "No phone"}`;

        document.getElementById("totalOrders").textContent =
            customer.total_orders;

        document.getElementById("totalValue").textContent =
            money(customer.total_value);

        document.getElementById("totalPaid").textContent =
            money(customer.total_paid);

        document.getElementById("outstanding").textContent =
            money(customer.outstanding);

        if (!customer.orders.length) {
            ordersList.innerHTML = "<p>This customer has no orders yet.</p>";
            return;
        }

        ordersList.innerHTML = customer.orders.map(order => `
            <a
                href="order-details.html?id=${encodeURIComponent(order.id)}"
                class="stat-card"
                style="display:block; margin-bottom:15px; text-decoration:none; color:inherit;"
            >
                <h3>${escapeHTML(order.order_reference)}</h3>
                <p>${escapeHTML(order.description)}</p>
                <p>Order Amount: ${money(order.amount)}</p>
                <p>Paid: ${money(order.amount_paid)}</p>
                <p>Balance: ${money(
                    Math.max(0, Number(order.amount) - Number(order.amount_paid))
                )}</p>
                <p>Status: ${escapeHTML(order.status)}</p>
                <p style="color:#2563eb;">View Order →</p>
            </a>
        `).join("");

    } catch (error) {
        ordersList.textContent = error.message;
    }
}

loadCustomer();
