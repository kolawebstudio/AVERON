
(function () {
    "use strict";

    const API_ORIGIN = "http://127.0.0.1:8000";
    const TOKEN_KEY = "averonAccessToken";

    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    const publicPages = [
        "index.html",
        "tracking.html",
        "login.html",
        "register.html"
    ];

    function getToken() {
        return localStorage.getItem(TOKEN_KEY);
    }

    function logout() {
        localStorage.removeItem(TOKEN_KEY);
        window.location.replace("login.html");
    }

    // Protect internal pages.
    if (!publicPages.includes(currentPage) && !getToken()) {
        window.location.replace("login.html");
        return;
    }

    // If already logged in, don't show login/register again.
    if (
        (currentPage === "login.html" || currentPage === "register.html") &&
        getToken()
    ) {
        window.location.replace("dashboard.html");
        return;
    }

    // Automatically attach the access token to AVERON API requests.
    const originalFetch = window.fetch.bind(window);

    window.fetch = async function (input, init = {}) {
        const requestUrl = input instanceof Request
            ? input.url
            : String(input);

        let parsedUrl;

        try {
            parsedUrl = new URL(requestUrl, window.location.href);
        } catch {
            return originalFetch(input, init);
        }

        if (parsedUrl.origin !== API_ORIGIN) {
            return originalFetch(input, init);
        }

        const headers = new Headers(
            input instanceof Request ? input.headers : undefined
        );

        new Headers(init.headers || {}).forEach((value, key) => {
            headers.set(key, value);
        });

        const token = getToken();

        if (token) {
            headers.set("Authorization", "Bearer " + token);
        }

        const response = await originalFetch(input, {
            ...init,
            headers
        });

        const isAuthRequest = parsedUrl.pathname.startsWith("/auth/");

        if (response.status === 401 && !isAuthRequest) {
            logout();
        }

        return response;
    };

    // Add a logout button to the existing sidebar.
    document.addEventListener("DOMContentLoaded", function () {
        const sidebar = document.querySelector(".sidebar");

        if (!sidebar || sidebar.querySelector("[data-averon-logout]")) {
            return;
        }

        const logoutButton = document.createElement("button");

        logoutButton.type = "button";
        logoutButton.textContent = "Log out";
        logoutButton.className = "averon-logout";
        logoutButton.setAttribute("data-averon-logout", "");

        logoutButton.addEventListener("click", logout);

        sidebar.appendChild(logoutButton);

        const style = document.createElement("style");
        style.textContent = `
            .averon-logout {
                display: block;
                width: calc(100% - 24px);
                margin: 24px 12px 12px;
                padding: 12px 15px;
                border: 1px solid rgba(255,255,255,.18);
                border-radius: 9px;
                background: transparent;
                color: #ffffff;
                text-align: left;
                font: inherit;
                cursor: pointer;
            }
            .averon-logout:hover {
                background: rgba(255,255,255,.10);
            }
        `;

        document.head.appendChild(style);
    });

    window.AVERONAuth = {
        logout,
        getToken
    };
})();
