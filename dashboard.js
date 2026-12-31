
const API_URL = "http://127.0.0.1:8000";

function formatMoney(value) {
  return Number(value || 0).toLocaleString("en-NG", {
    style: "currency",
    currency: "NGN"
  });
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[character]);
}

async function loadDashboard() {
  const recentOrders = document.getElementById("recentOrders");
  const recentPayments = document.getElementById("recentPayments");

  try {
    const [ordersResponse, paymentsResponse] = await Promise.all([
      fetch(`${API_URL}/orders`),
      fetch(`${API_URL}/payments`)
    ]);

    if (!ordersResponse.ok || !paymentsResponse.ok) {
      throw new Error("Unable to load dashboard information.");
    }

    const orders = await ordersResponse.json();
    const payments = await paymentsResponse.json();

    const totalSales = orders.reduce(
      (sum, order) => sum + Number(order.amount_paid || 0),
      0
    );

    const outstanding = orders.reduce(
      (sum, order) =>
        sum + Math.max(0, Number(order.amount) - Number(order.amount_paid || 0)),
      0
    );

    const pending = orders.filter(order =>
      Number(order.amount) > Number(order.amount_paid || 0)
    ).length;

    document.getElementById("totalSales").textContent = formatMoney(totalSales);
    document.getElementById("outstandingPayments").textContent = formatMoney(outstanding);
    document.getElementById("totalOrders").textContent = orders.length;
    document.getElementById("pendingOrders").textContent = pending;

    const sortedOrders = [...orders].reverse().slice(0, 5);

    if (!sortedOrders.length) {
      recentOrders.innerHTML = `
        <h3>No orders yet</h3>
        <p>Your customer orders will appear here.</p>
        <a href="orders.html" class="primary-button">Create Your First Order</a>
      `;
    } else {
      recentOrders.className = "";
      recentOrders.innerHTML = sortedOrders.map(order => `
        <div class="stat-card" style="margin-bottom: 12px;">
          <h3>${escapeHTML(order.order_reference)}</h3>
          <p>${escapeHTML(order.customer_name)}</p>
          <p>${escapeHTML(order.description)}</p>
          <h3>${formatMoney(order.amount)}</h3>
          <p>Status: ${escapeHTML(order.status)}</p>
          <a href="order-details.html?id=${encodeURIComponent(order.id)}">
            View order →
          </a>
        </div>
      `).join("");
    }

    const sortedPayments = [...payments].reverse().slice(0, 5);

    if (!sortedPayments.length) {
      recentPayments.innerHTML = `
        <h3>No payments yet</h3>
        <p>Payment records will appear here.</p>
        <a href="payment.html">Create a payment request →</a>
      `;
    } else {
      recentPayments.className = "";
      recentPayments.innerHTML = sortedPayments.map(payment => `
        <div class="stat-card" style="margin-bottom: 12px;">
          <h3>${escapeHTML(payment.payment_reference)}</h3>
          <p>Order: ${escapeHTML(payment.order_reference || payment.order_id)}</p>
          <p>Customer: ${escapeHTML(payment.customer_name || "Customer")}</p>
          <h3>${formatMoney(payment.amount)}</h3>
          <p>Status: ${escapeHTML(payment.status)}</p>
        </div>
      `).join("");
    }

  } catch (error) {
    recentOrders.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
    recentPayments.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
  }
}

loadDashboard();
