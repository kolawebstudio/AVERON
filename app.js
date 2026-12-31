
console.log("AVERON is running!");

// Find both Get Started buttons
const startButtons = document.querySelectorAll(
    ".primary-button, .nav-button"
);

// Make both buttons respond to clicks
startButtons.forEach(function(button) {

    button.addEventListener("click", function(event) {
        event.preventDefault();

        alert("Welcome to AVERON! Your payment journey starts here.");
    });

});
