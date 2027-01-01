
const API_URL = "http://127.0.0.1:8000";

const paymentForm = document.getElementById("paymentForm");
const orderSelect = document.getElementById("orderSelect");
const amountInput = document.getElementById("amount");
const orderBalance = document.getElementById("orderBalance");
const paymentMessage = document.getElementById("paymentMessage");
const paymentButton = document.getElementById("paymentButton");
const paymentsList = document.getElementById("paymentsList");

const feePreview = document.getElementById("feePreview");
const customerTotalPreview = document.getElementById("customerTotalPreview");
const earningsSummary = document.getElementById("earningsSummary");

let orders = [];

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

function calculateFee(amount) {
    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return 0;
    }

    // Work in kobo to avoid most floating-point currency rounding issues.
    const amountKobo = Math.round(numericAmount * 100);
    const calculatedFeeKobo = Math.round(amountKobo * 0.015);
    const feeKobo = Math.min(
        Math.max(calculatedFeeKobo, 5000),
        50000
    );

    return feeKobo / 100;
}

function getOrderTotal(order) {
    if (order.total_amount !== undefined && order.total_amount !== null) {
        return Number(order.total_amount);
    }

    return Number(order.amount || 0) + Number(order.delivery_fee || 0);
}

function getOrderBalance(order) {
    return Math.max(
        0,
        getOrderTotal(order) - Number(order.amount_paid || 0)
    );
}

function updateFeePreview() {
    if (!feePreview || !customerTotalPreview) {
        return;
    }

    const amount = Number(amountInput.value);

    if (!Number.isFinite(amount) || amount <= 0) {
        feePreview.textContent = formatMoney(0);
        customerTotalPreview.textContent = formatMoney(0);
        return;
    }

    const fee = calculateFee(amount);
    const total = amount + fee;

    feePreview.textContent = formatMoney(fee);
    customerTotalPreview.textContent = formatMoney(total);
}

async function loadOrders() {
    try {
        const response = await fetch(`${API_URL}/orders`);

        if (!response.ok) {
            throw new Error("Could not load orders.");
        }

        orders = await response.json();

        orderSelect.innerHTML =
            '<option value="">Select an order</option>';

        const availableOrders = orders.filter(order => {
            return getOrderBalance(order) > 0;
        });

        if (availableOrders.length === 0) {
            orderSelect.innerHTML =
                '<option value="">No outstanding orders</option>';
            updateOrderBalance();
            return;
        }

        availableOrders.forEach(order => {
            const balance = getOrderBalance(order);

            const option = document.createElement("option");
            option.value = order.id;
            option.textContent =
                `${order.order_reference} — ${order.customer_name} — Balance: ${formatMoney(balance)}`;

            orderSelect.appendChild(option);
        });

    } catch (error) {
        orderSelect.innerHTML =
            '<option value="">Unable to load orders</option>';

        paymentMessage.textContent = error.message;
    }
}

function updateOrderBalance() {
    const order = orders.find(
        item => item.id === Number(orderSelect.value)
    );

    if (!order) {
        orderBalance.textContent = "";
        amountInput.removeAttribute("max");
        updateFeePreview();
        return;
    }

    const balance = getOrderBalance(order);

    orderBalance.textContent =
        `Outstanding balance: ${formatMoney(balance)}`;

    amountInput.max = balance.toFixed(2);
    amountInput.placeholder = `Maximum ${balance.toFixed(2)}`;

    updateFeePreview();
}

async function loadPayments() {
    paymentsList.innerHTML = "<p>Loading payments...</p>";

    try {
        const response = await fetch(`${API_URL}/payments`);

        if (!response.ok) {
            throw new Error("Could not load payments.");
        }

        const payments = await response.json();

        if (!payments.length) {
            paymentsList.innerHTML = `
                <div class="empty-state">
                    <h3>No payments yet</h3>
                    <p>Payment records will appear here when created.</p>
                </div>
            `;
            return;
        }

        paymentsList.innerHTML = payments.map(payment => `
            <div class="stat-card" style="margin-bottom: 15px;">
                <h3>${escapeHTML(payment.payment_reference)}</h3>

                <p>
                    Order:
                    ${escapeHTML(payment.order_reference || payment.order_id)}
                </p>

                <p>
                    Customer:
                    ${escapeHTML(payment.customer_name || "Customer")}
                </p>

                <p>Order payment amount: ${formatMoney(payment.amount)}</p>

                <p>
                    AVERON fee:
                    ${formatMoney(payment.averon_fee)}
                </p>

                <h2>
                    Customer total:
                    ${formatMoney(
                        payment.customer_total ?? payment.amount
                    )}
                </h2>

                <p>
                    Status:
                    <strong>${escapeHTML(payment.status)}</strong>
                </p>

                ${
                    payment.account_number
                        ? `
                            <p>
                                Account number:
                                <strong>${escapeHTML(payment.account_number)}</strong>
                            </p>
                            <p>
                                Bank:
                                ${escapeHTML(payment.bank_name || "Bank")}
                            </p>
                            <p>
                                Account name:
                                ${escapeHTML(payment.account_name || "")}
                            </p>
                        `
                        : ""
                }

                ${
                    payment.expires_at
                        ? `<p>Transfer expiry: ${escapeHTML(payment.expires_at)}</p>`
                        : ""
                }

                ${
                    payment.checkout_url
                        ? `
                            <p>
                                <a href="${escapeHTML(payment.checkout_url)}"
                                   target="_blank"
                                   rel="noopener noreferrer">
                                    Open payment checkout
                                </a>
                            </p>
                        `
                        : ""
                }

                <small>
                    ${payment.created_at
                        ? new Date(payment.created_at).toLocaleString("en-NG")
                        : ""}
                </small>
            </div>
        `).join("");

    } catch (error) {
        paymentsList.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
    }
}

async function loadEarnings() {
    if (!earningsSummary) {
        return;
    }

    earningsSummary.innerHTML = "<p>Loading earnings...</p>";

    try {
        const response = await fetch(`${API_URL}/earnings/summary`);

        if (!response.ok) {
            throw new Error("Could not load AVERON earnings.");
        }

        const earnings = await response.json();

        earningsSummary.innerHTML = `
            <div class="transactions">
                <div class="stat-card">
                    <p>Total AVERON fees earned</p>
                    <h2>${formatMoney(earnings.total_fees_earned)}</h2>
                    <small>From successfully verified payments</small>
                </div>

                <div class="stat-card">
                    <p>Pending fees</p>
                    <h2>${formatMoney(earnings.pending_fees)}</h2>
                    <small>Not yet counted as earned</small>
                </div>

                <div class="stat-card">
                    <p>Successful order payment volume</p>
                    <h2>${formatMoney(earnings.successful_payment_volume)}</h2>
                    <small>Excludes AVERON fees</small>
                </div>

                <div class="stat-card">
                    <p>Successful payments</p>
                    <h2>${Number(earnings.successful_payment_count || 0)}</h2>
                    <small>
                        ${Number(earnings.pending_payment_count || 0)} pending ·
                        ${Number(earnings.failed_payment_count || 0)} failed
                    </small>
                </div>
            </div>

            <p style="margin-top: 15px;">
                Fee rate: ${Number(earnings.fee_rate_percent || 1.5).toFixed(2)}%
                · Minimum: ${formatMoney(earnings.minimum_fee)}
                · Maximum: ${formatMoney(earnings.maximum_fee)}
            </p>
        `;

    } catch (error) {
        earningsSummary.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
    }
}

paymentForm.addEventListener("submit", async event => {
    event.preventDefault();

    const orderId = Number(orderSelect.value);
    const amount = Number(amountInput.value);

    const order = orders.find(item => item.id === orderId);

    if (!order) {
        paymentMessage.textContent = "Please select a valid order.";
        return;
    }

    const balance = getOrderBalance(order);

    if (!Number.isFinite(amount) || amount <= 0 || amount > balance) {
        paymentMessage.textContent =
            `Enter a valid amount. Outstanding balance: ${formatMoney(balance)}`;
        return;
    }

    paymentButton.disabled = true;
    paymentButton.textContent = "Creating...";
    paymentMessage.textContent = "";

    try {
        const response = await fetch(
            `${API_URL}/orders/${orderId}/payments`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ amount })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Payment request could not be created."
            );
        }

        paymentMessage.textContent =
            `Payment request created. Reference: ${result.payment_reference}. ` +
            `Order amount: ${formatMoney(result.amount)}. ` +
            `AVERON fee: ${formatMoney(result.averon_fee)}. ` +
            `Customer total: ${formatMoney(result.customer_total)}. ` +
            `Status: ${result.status}.`;

        if (result.account_number) {
            paymentMessage.textContent +=
                ` Transfer to ${result.account_number} (${result.bank_name || "Bank"}).`;
        }

        paymentForm.reset();

        await loadOrders();
        await loadPayments();
        await loadEarnings();

        updateOrderBalance();
        updateFeePreview();

    } catch (error) {
        paymentMessage.textContent = error.message;

    } finally {
        paymentButton.disabled = false;
        paymentButton.textContent = "Create Payment Request";
    }
});

orderSelect.addEventListener("change", updateOrderBalance);
amountInput.addEventListener("input", updateFeePreview);

document.getElementById("refreshPayments")
    .addEventListener("click", async () => {
        await loadPayments();
        await loadEarnings();
    });

loadOrders();
loadPayments();
loadEarnings();
updateFeePreview();
