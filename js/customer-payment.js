
const customerOrder = document.getElementById("customerOrder");
const payNowButton = document.getElementById("payNowButton");
const paymentMessage = document.getElementById("paymentMessage");

const params = new URLSearchParams(window.location.search);
const orderId = params.get("id");

const orders = JSON.parse(localStorage.getItem("averonOrders")) || [];
const order = orders.find(item => item.id === orderId);

function money(amount) {
    return Number(amount).toLocaleString("en-NG", {
        style: "currency",
        currency: "NGN"
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

if (!order) {
    customerOrder.innerHTML = `
        <h2>Order Not Found</h2>
        <p>This payment request may be invalid.</p>
    `;
    payNowButton.disabled = true;
} else {
    const paid = order.amountPaid || 0;
    const balance = Math.max(0, order.amount - paid);

    customerOrder.innerHTML = `
        <div class="stat-card">
            <h2>${escapeHTML(order.description)}</h2>
            <p>Order ID: ${escapeHTML(order.id)}</p>
            <p>Seller: AVERON Business</p>
            <hr>
            <p>Order Total: ${money(order.amount)}</p>
            <p>Already Paid: ${money(paid)}</p>
            <h2>Amount Due: ${money(balance)}</h2>
            <p>Payment Status: ${escapeHTML(order.status)}</p>
        </div>
    `;

    if (balance <= 0) {
        payNowButton.disabled = true;
        payNowButton.textContent = "Order Fully Paid";
    }
}

payNowButton.addEventListener("click", function() {
    if (!order) return;

    paymentMessage.textContent =
        "Payment gateway integration is coming next. No money has been collected.";
});
