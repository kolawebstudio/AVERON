AVERON DELIVERY MANAGEMENT UPGRADE
==================================

This package is designed to be applied to your existing AVERON project.
It does NOT replace your database models or delete existing records.

FILES
-----
frontend/deliveries.html
  Replace your existing frontend/deliveries.html.

frontend/js/deliveries.js
  Replace your existing frontend/js/deliveries.js.

frontend/js/order-details.js
  Replace your existing frontend/js/order-details.js.

frontend/tracking.html
  NEW public tracking page. Copy into frontend/.

frontend/js/tracking.js
  NEW public tracking page script. Copy into frontend/js/.

frontend/css/delivery-upgrade.css
  Add this stylesheet link AFTER css/style.css on deliveries.html,
  order-details.html, and tracking.html:
  <link rel="stylesheet" href="css/delivery-upgrade.css" />

backend/tracking_endpoint.py
  Add the route code to backend/app/main.py. The exact insertion and
  safety notes are in backend/BACKEND_INSTRUCTIONS.txt.

backend/BACKEND_INSTRUCTIONS.txt
  Apply the public tracking endpoint and null-update guard without
  replacing your existing main.py.

TESTING
-------
1. Start the backend from the backend folder:
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload

2. Start VS Code Live Server from the frontend folder.

3. Open deliveries.html and confirm the existing delivery is listed.
4. Open order-details.html?id=1 and confirm delivery editing still works.
5. Copy the tracking number shown on the delivery record.
6. Open tracking.html?tracking=YOUR_TRACKING_NUMBER.
7. Change the delivery status in order details, then refresh tracking.html.
8. Test an invalid tracking number; it should show a not-found message.

IMPORTANT
---------
The public tracking endpoint deliberately returns only:
- tracking number
- recipient first name
- city and state
- current status
- creation/update timestamps
- status history (status and timestamp only)

It does not return phone, full street address, private delivery notes,
internal order ID, payment data, or customer email.

This remains a development-stage application. The existing API currently
has no authentication or business-level authorization, and CORS is open.
Do not expose the admin API publicly or use real customer information
until authentication, authorization, rate limiting, and production CORS
settings have been implemented.
