
const API_URL = "http://127.0.0.1:8000";

const customersList = document.getElementById("customersList");
const customerSearch = document.getElementById("customerSearch");

let customers = [];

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

function renderCustomers(list) {
    if (!list.length) {
        customersList.innerHTML = `
            <div class="empty-state">
                <h3>No customers found</h3>
                <p>Customers will appear here when you create orders.</p>
            </div>
        `;
        return;
    }

    customersList.innerHTML = list.map(customer => `
        <a
            href="customer-details.html?id=${encodeURIComponent(customer.id)}"
            class="stat-card"
            style="display:block; margin-bottom:15px; color:inherit; text-decoration:none;"
        >
            <h3>${escapeHTML(customer.name)}</h3>
            <p>${escapeHTML(customer.email || "No email provided")}</p>
            <p>${escapeHTML(customer.phone || "No phone provided")}</p>
            <p>Orders: ${customer.total_orders}</p>
            <p>Paid: ${money(customer.total_paid)}</p>
            <p>Outstanding: ${money(customer.outstanding)}</p>
            <p style="color:#2563eb;">View Customer Profile →</p>
        </a>
    `).join("");
}

async function loadCustomers() {
    customersList.innerHTML = "<p>Loading customers...</p>";

    try {
        const response = await fetch(`${API_URL}/customers`);

        if (!response.ok) {
            throw new Error("Unable to retrieve customers.");
        }

        customers = await response.json();

        document.getElementById("totalCustomers").textContent =
            customers.length;

        document.getElementById("customerOrders").textContent =
            customers.reduce((sum, customer) =>
                sum + Number(customer.total_orders), 0
            );

        document.getElementById("customerOutstanding").textContent =
            money(customers.reduce((sum, customer) =>
                sum + Number(customer.outstanding), 0
            ));

        renderCustomers(customers);

    } catch (error) {
        customersList.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
    }
}

customerSearch.addEventListener("input", () => {
    const query = customerSearch.value.toLowerCase().trim();

    const filtered = customers.filter(customer =>
        [
            customer.name,
            customer.email,
            customer.phone
        ].some(value => String(value || "").toLowerCase().includes(query))
    );

    renderCustomers(filtered);
});

loadCustomers();
