
const API_URL = "http://127.0.0.1:8000";

const orderForm = document.getElementById("orderForm");
const ordersList = document.getElementById("ordersList");

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function money(value) {
    return `₦${Number(value || 0).toLocaleString("en-NG", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

async function loadOrders() {
    if (!ordersList) return;

    ordersList.innerHTML = "<p>Loading orders...</p>";

    try {
        const response = await fetch(`${API_URL}/orders`);
        const orders = await response.json();

        if (!response.ok) {
            throw new Error(orders.detail || "Could not load orders.");
        }

        if (!Array.isArray(orders) || orders.length === 0) {
            ordersList.innerHTML = "<p>No orders yet.</p>";
            return;
        }

        ordersList.innerHTML = orders.map(order => {
            const itemAmount = Number(order.amount || 0);
            const deliveryFee = Number(order.delivery_fee || 0);
            const total = Number(order.total_amount ?? (itemAmount + deliveryFee));
            const paid = Number(order.amount_paid || 0);
            const balance = Number(order.balance ?? Math.max(total - paid, 0));
            const reference = order.order_reference || order.reference || `Order #${order.id}`;

            return `
                <div class="stat-card order-card">
                    <h3>${escapeHTML(reference)}</h3>

                    <p><strong>Customer:</strong> ${escapeHTML(order.customer_name || "—")}</p>
                    <p><strong>Item:</strong> ${escapeHTML(order.description || "—")}</p>
                    <p><strong>Product Amount:</strong> ${money(itemAmount)}</p>
                    <p><strong>Delivery Fee:</strong> ${money(deliveryFee)}</p>
                    <p><strong>Total Payable:</strong> ${money(total)}</p>
                    <p><strong>Paid:</strong> ${money(paid)}</p>
                    <p><strong>Outstanding Balance:</strong> ${money(balance)}</p>
                    <p><strong>Status:</strong> ${escapeHTML(order.status || "Awaiting Payment")}</p>

                    <div class="order-actions">
                        <a href="order-details.html?id=${encodeURIComponent(order.id)}">
                            View Order Details
                        </a>

                        <button
                            type="button"
                            class="delete-order-btn"
                            data-order-id="${escapeHTML(order.id)}"
                        >
                            Delete Order
                        </button>
                    </div>
                </div>
            `;
        }).join("");

    } catch (error) {
        ordersList.innerHTML = `<p>${escapeHTML(error.message || "Could not load orders.")}</p>`;
    }
}

// CREATE ORDER
if (orderForm) {
    orderForm.addEventListener("submit", async event => {
        event.preventDefault();

        const formData = new FormData(orderForm);

        let settings = {};

        try {
            settings = JSON.parse(localStorage.getItem("averonSettings")) || {};
        } catch {
            settings = {};
        }

        const payload = {
            customer_name: formData.get("customer_name")?.trim(),
            customer_email: formData.get("customer_email")?.trim(),
            customer_phone: formData.get("customer_phone")?.trim(),
            description: formData.get("description")?.trim(),
            amount: Number(formData.get("amount")),
            delivery_fee: Number(settings.deliveryFee || 0),
            order_prefix: settings.orderPrefix || "AV",
            default_status: settings.defaultStatus || "Awaiting Payment"
        };

        try {
            const response = await fetch(`${API_URL}/orders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.detail || "Could not create order.");
            }

            alert(
                `Order created successfully.\nTotal payable: ${money(
                    result.total_amount ?? (payload.amount + payload.delivery_fee)
                )}`
            );

            orderForm.reset();
            await loadOrders();

        } catch (error) {
            alert(error.message || "Could not create order.");
        }
    });
}

// DELETE ORDER
if (ordersList) {
    ordersList.addEventListener("click", async event => {
        const button = event.target.closest(".delete-order-btn");

        if (!button) return;

        const orderId = button.dataset.orderId;

        if (!orderId) return;

        const confirmed = confirm(
            "Delete this order? This action cannot be undone. Orders with payment records cannot be deleted."
        );

        if (!confirmed) return;

        button.disabled = true;
        button.textContent = "Deleting...";

        try {
            const response = await fetch(
                `${API_URL}/orders/${encodeURIComponent(orderId)}`,
                {
                    method: "DELETE"
                }
            );

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(result.detail || "Could not delete this order.");
            }

            alert("Order deleted successfully.");

            await loadOrders();

        } catch (error) {
            alert(error.message || "Could not delete this order.");

            button.disabled = false;
            button.textContent = "Delete Order";
        }
    });
}

loadOrders();
