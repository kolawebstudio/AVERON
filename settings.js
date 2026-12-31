document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    const STORAGE_KEY = "averonSettings";

    // ----------------------------------
    // STORAGE
    // ----------------------------------

    function readSettings() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        } catch (error) {
            console.error("Could not read settings:", error);
            return {};
        }
    }

    function saveSettings(data) {
        const current = readSettings();
        const updated = { ...current, ...data };

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            return true;
        } catch (error) {
            console.error("Could not save settings:", error);
            return false;
        }
    }

    const settings = readSettings();

    function getElement(id) {
        return document.getElementById(id);
    }

    function showMessage(id, message, success = true) {
        const element = getElement(id);

        if (!element) return;

        element.textContent = message;
        element.classList.toggle("error", !success);
        element.classList.toggle("success", success);
    }

    function getFieldValues(fieldIds, trim = true) {
        const values = {};

        fieldIds.forEach((id) => {
            const field = getElement(id);

            if (!field) return;

            values[id] = trim && typeof field.value === "string"
                ? field.value.trim()
                : field.value;
        });

        return values;
    }

    function loadTextFields(fieldIds) {
        fieldIds.forEach((id) => {
            const field = getElement(id);

            if (field && settings[id] !== undefined) {
                field.value = settings[id];
            }
        });
    }

    function loadCheckboxes(fieldIds) {
        fieldIds.forEach((id) => {
            const field = getElement(id);

            if (!field) return;

            field.checked = settings[id] !== undefined
                ? Boolean(settings[id])
                : true;
        });
    }

    function handleForm(formId, messageId, callback) {
        const form = getElement(formId);

        if (!form) return;

        form.addEventListener("submit", (event) => {
            event.preventDefault();

            const result = callback();

            if (result) {
                showMessage(messageId, "Settings saved successfully.");
            } else {
                showMessage(
                    messageId,
                    "Could not save your settings. Please try again.",
                    false
                );
            }
        });
    }

    // ----------------------------------
    // SETTINGS MENU
    // ----------------------------------

    const tabs = document.querySelectorAll(".settings-tab");
    const panels = document.querySelectorAll(".settings-panel");

    function openTab(tabName) {
        const targetPanel = getElement(tabName);

        if (!targetPanel) return;

        tabs.forEach((tab) => {
            const active = tab.dataset.tab === tabName;

            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
        });

        panels.forEach((panel) => {
            const active = panel.id === tabName;

            panel.classList.toggle("active", active);
            panel.hidden = !active;
        });
    }

    tabs.forEach((tab) => {
        tab.setAttribute(
            "aria-selected",
            String(tab.classList.contains("active"))
        );

        tab.addEventListener("click", () => {
            openTab(tab.dataset.tab);
        });
    });

    const activeTab = document.querySelector(".settings-tab.active");

    if (activeTab) {
        openTab(activeTab.dataset.tab);
    }

    // ----------------------------------
    // BUSINESS PROFILE
    // ----------------------------------

    const businessFields = [
        "businessName",
        "businessEmail",
        "businessPhone",
        "businessAddress",
        "businessDescription"
    ];

    loadTextFields(businessFields);

    handleForm("businessForm", "businessMessage", () => {
        return saveSettings(getFieldValues(businessFields));
    });

    // ----------------------------------
    // ORDER PREFERENCES
    // ----------------------------------

    const orderFields = [
        "orderPrefix",
        "defaultOrderStatus"
    ];

    loadTextFields(orderFields);

    handleForm("orderSettingsForm", "orderSettingsMessage", () => {
        return saveSettings(getFieldValues(orderFields));
    });

    // ----------------------------------
    // DELIVERY PREFERENCES
    // ----------------------------------

    const deliveryFields = [
        "defaultDeliveryState",
        "defaultDeliveryCity",
        "deliveryFee"
    ];

    loadTextFields(deliveryFields);

    handleForm("deliverySettingsForm", "deliverySettingsMessage", () => {
        const values = getFieldValues(deliveryFields);

        if (
            values.deliveryFee !== undefined &&
            (
                values.deliveryFee === "" ||
                !Number.isFinite(Number(values.deliveryFee)) ||
                Number(values.deliveryFee) < 0
            )
        ) {
            showMessage(
                "deliverySettingsMessage",
                "Enter a valid delivery fee.",
                false
            );

            return false;
        }

        return saveSettings(values);
    });

    // ----------------------------------
    // NOTIFICATION PREFERENCES
    // ----------------------------------

    const notificationFields = [
        "notifyOrders",
        "notifyPayments",
        "notifyDeliveries",
        "notifyOutstanding"
    ];

    loadCheckboxes(notificationFields);

    handleForm(
        "notificationForm",
        "notificationMessage",
        () => {
            const values = {};

            notificationFields.forEach((id) => {
                const field = getElement(id);

                if (field) {
                    values[id] = field.checked;
                }
            });

            return saveSettings(values);
        }
    );

    // ----------------------------------
    // APPEARANCE
    // ----------------------------------

    const appearanceMode = getElement("appearanceMode");

    if (appearanceMode) {
        appearanceMode.value = settings.appearanceMode === "dark"
            ? "dark"
            : "light";

        // Apply immediately when the user changes the selection.
        appearanceMode.addEventListener("change", () => {
            if (window.AVERONTheme) {
                window.AVERONTheme.apply(appearanceMode.value);
            }
        });
    }

    handleForm("appearanceForm", "appearanceMessage", () => {
        const selectedTheme = appearanceMode
            ? appearanceMode.value
            : "light";

        const saved = saveSettings({
            appearanceMode: selectedTheme
        });

        if (saved && window.AVERONTheme) {
            window.AVERONTheme.apply(selectedTheme);
        }

        return saved;
    });
});