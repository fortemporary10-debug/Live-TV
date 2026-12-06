# SAE RIT Tool Management System

Full-stack tool management system with a Node.js/Express backend, SQLite database, and the existing responsive frontend design.

## Run it

1. Install dependencies (already included in node_modules):
   ```
   npm install
   ```
2. Start the server:
   ```
   npm start
   ```
3. Open http://localhost:3000 in a modern browser.

## Demo admin login

- Username: `saeadmin`
- Password: `RITtools2026`

Set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and `JWT_SECRET` environment variables for production.

## Features

- Borrow tools with multi-tool selection and quantity controls
- Inventory with search/filter, low-stock indicators
- Admin workspace: overview, borrowing records, inventory, categories, returns, history, reports, settings
- Server-side timestamps (IST), database transactions, hashed passwords, secure sessions
