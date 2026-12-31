(function () {
    "use strict";

    const SETTINGS_KEY = "averonSettings";

    function getSettings() {
        try {
            return JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
        } catch (error) {
            console.error("Could not read AVERON settings:", error);
            return {};
        }
    }

    function getSavedTheme() {
        const settings = getSettings();

        return settings.appearanceMode === "dark" ? "dark" : "light";
    }

    function applyTheme(theme) {
        const selectedTheme = theme === "dark" ? "dark" : "light";
        const isDark = selectedTheme === "dark";

        document.documentElement.classList.toggle("dark-mode", isDark);

        if (document.body) {
            document.body.classList.toggle("dark-mode", isDark);
        }

        document.documentElement.dataset.theme = selectedTheme;

        return selectedTheme;
    }

    function initialiseTheme() {
        applyTheme(getSavedTheme());
    }

    // Make theme functions available to settings.js.
    window.AVERONTheme = {
        apply: applyTheme,
        getSaved: getSavedTheme
    };

    // Apply as early as possible to reduce theme flicker.
    initialiseTheme();

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialiseTheme, {
            once: true
        });
    }
})();