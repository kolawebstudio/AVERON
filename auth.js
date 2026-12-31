
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    const API_URL = "http://127.0.0.1:8000";
    const TOKEN_KEY = "averonAccessToken";

    function showMessage(element, message, isError = true) {
        if (!element) return;

        element.textContent = message;
        element.classList.toggle("error", isError);
        element.classList.toggle("success", !isError);
    }

    async function submitAuth(url, data, button, messageElement) {
        button.disabled = true;
        button.textContent = "Please wait...";

        showMessage(messageElement, "");

        try {
            const response = await fetch(API_URL + url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(data)
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                let errorMessage = "Something went wrong. Please try again.";

                if (typeof result.detail === "string") {
                    errorMessage = result.detail;
                } else if (Array.isArray(result.detail)) {
                    errorMessage = result.detail
                        .map(item => item.msg)
                        .join(", ");
                }

                throw new Error(errorMessage);
            }

            if (!result.access_token) {
                throw new Error("The server did not return an access token.");
            }

            localStorage.setItem(TOKEN_KEY, result.access_token);

            showMessage(
                messageElement,
                "Success. Opening your dashboard...",
                false
            );

            window.location.replace("dashboard.html");

        } catch (error) {
            showMessage(
                messageElement,
                error.message || "Unable to connect to AVERON."
            );

            button.disabled = false;
            button.textContent = url.includes("register")
                ? "Create account"
                : "Log in";
        }
    }

    // LOGIN
    const loginForm = document.getElementById("loginForm");

    if (loginForm) {
        loginForm.addEventListener("submit", function (event) {
            event.preventDefault();

            const email = document.getElementById("loginEmail").value.trim();
            const password = document.getElementById("loginPassword").value;
            const button = document.getElementById("loginButton");
            const message = document.getElementById("loginMessage");

            submitAuth(
                "/auth/login",
                { email, password },
                button,
                message
            );
        });
    }

    // REGISTRATION
    const registerForm = document.getElementById("registerForm");

    if (registerForm) {
        registerForm.addEventListener("submit", function (event) {
            event.preventDefault();

            const businessName = document
                .getElementById("businessName").value.trim();

            const email = document
                .getElementById("registerEmail").value.trim();

            const phone = document
                .getElementById("registerPhone").value.trim();

            const password = document
                .getElementById("registerPassword").value;

            const confirmPassword = document
                .getElementById("confirmPassword").value;

            const button = document.getElementById("registerButton");
            const message = document.getElementById("registerMessage");

            if (password !== confirmPassword) {
                showMessage(message, "Your passwords do not match.");
                return;
            }

            if (password.length < 10) {
                showMessage(message, "Your password must contain at least 10 characters.");
                return;
            }

            submitAuth(
                "/auth/register",
                {
                    business_name: businessName,
                    email,
                    phone: phone || null,
                    password
                },
                button,
                message
            );
        });
    }
});
