# ShopLedger

ShopLedger is a small Node.js and Express point-of-sale app for a retail and wholesale shop. It provides a browser-based checkout, product and stock views, customer Khata (credit) accounts and settlements, coupon discounts, GST reporting, and printable HTML invoices.

> **Invoice calculation note:** Checkout totals are calculated by `lib/pricing.js` using HSN GST slabs and coupon discounts apportioned before tax. The printable invoice recalculates figures in `lib/invoice.js`; it currently uses its own discount and tax logic and can disagree with the saved order. Check the GST reconciliation report before relying on invoice figures.

## Requirements

- Node.js
- npm

Dependencies are declared in `package.json` (`express` and `body-parser`).

## Run locally

```sh
npm install
npm start
```

By default, open [http://localhost:3000](http://localhost:3000). Set the `PORT` environment variable to use a different port.

The repository does not define an automated test suite: `npm test` is a placeholder that exits with an error.

## Main features

- POS catalog and cart with live pricing preview
- Product inventory checks and stock deduction when an order is placed
- Cash and registered-customer Khata billing
- Customer settlement recording
- Configured coupon codes and HSN-based GST rates
- Order listing and cancellation
- Dashboard and GST reconciliation reports
- Printable HTML invoice at `/orders/:id/invoice`
- Admin JSON export at `/api/admin/export?key=...`

## Project layout

```text
server.js             Express app, static UI, router mounting, invoice endpoint
config.js             Shop settings, GST slabs, coupons, and inventory defaults
routes/
  orders.js           Order checkout, listing, lookup, and cancellation
  products.js         Product catalog and active coupons
  customers.js        Customer balances and Khata settlements
  reports.js          Dashboard, pricing preview, GST reconciliation, export
lib/
  store.js            Reads/writes data/db.json and appends audit entries
  pricing.js          Checkout subtotal, coupon discount, and tax totals
  tax.js              GST slab lookup and CGST/SGST split
  coupons.js          Coupon normalization, validation, and discount calculation
  inventory.js        Stock checks, deduction, release, and summaries
  orders.js           Order creation, lookup, cancellation, and filtering
  ledger.js           Khata balances and settlement operations
  invoice.js          Printable invoice HTML and its independent figure calculation
  reports.js          Dashboard and GST reconciliation calculations
  dates.js            Shop date formatting and fiscal-year helpers
public/               Browser UI (index.html, js/app.js, css/style.css)
data/db.json          Local JSON data store and sample shop data
docs/architecture.svg Architecture and checkout flow diagram
```

## API overview

All API routes are mounted below `/api`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/products` | List/search products, optionally filter by category |
| `GET` | `/api/coupons` | List active coupons |
| `POST` | `/api/pricing/preview` | Calculate a cart preview |
| `GET` | `/api/orders` | List orders with optional filters |
| `GET` | `/api/orders/:id` | Fetch one order |
| `POST` | `/api/orders` | Place an order |
| `POST` | `/api/orders/:id/cancel` | Cancel an order |
| `GET` | `/api/customers` | List customers and recent settlements |
| `POST` | `/api/customers/:id/settle` | Record a Khata settlement |
| `GET` | `/api/reports/dashboard` | Dashboard summary and recent audit entries |
| `GET` | `/api/reports/gst-reconciliation` | Compare stored checkout totals with invoice recalculations |
| `GET` | `/api/admin/export?key=...` | Export the complete JSON database |

`POST /api/orders` expects a JSON object with an `items` array. Each item should contain a product `id` and `qty`. Optional fields include `coupon`, `paymentMode` (`cash` or `khata`), `customer`, and `customerId` (required for Khata billing).

## Data and operational notes

- The application reads and writes `data/db.json` directly. Back up this file before changing or deploying the application.
- The store performs synchronous whole-file reads and writes; it is a simple local setup and does not provide database transactions or concurrent-write protection.
- Shop identity, GST configuration, coupon definitions, and the admin export key are in `config.js`. Review these values before using the app for a real shop.
- The admin export key is configured in source and sent as a URL query parameter. Restrict access appropriately before exposing the app beyond a trusted environment.
- `docs/architecture.svg` shows the application modules and order flow.
