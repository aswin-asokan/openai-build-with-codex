# Repository Guidelines

## Project Structure & Module Organization

ShopLedger is a Node.js/Express POS application. `server.js` configures the app and mounts the API routers in `routes/`. Business logic lives in `lib/` (pricing, tax, coupons, inventory, orders, Khata ledger, reports, invoices, dates, and JSON storage). Browser assets are in `public/`; shop settings are in `config.js`; local application data is in `data/db.json`. The architecture diagram is `docs/architecture.svg`. There is no test directory or existing test suite.

## Build, Test, and Development Commands

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs `node server.js`; the default local URL is `http://localhost:3000`. Set `PORT` to change the port.
- `npm test` is currently a placeholder that exits with an error; do not treat it as a passing test suite.

Do not start the server against important data without backing up `data/db.json`: the app writes directly to this file.

## Coding Style & Naming Conventions

Follow the existing CommonJS JavaScript style. Use two-space indentation, single-quoted strings, semicolons, and descriptive camelCase function and variable names. Keep HTTP request handling in `routes/` and reusable domain logic in `lib/`. Name route and library files by their domain, such as `routes/orders.js` and `lib/pricing.js`. No formatter or linter is configured; keep changes consistent with nearby code.

## Testing Guidelines

No test framework, test files, or coverage requirement is configured. For changes, manually inspect the affected route and module paths and exercise the relevant behavior in a safe local setup. Add automated tests when introducing a test framework, and document the command contributors should use to run them.

## Commit & Pull Request Guidelines

The available Git history contains only `Initial commit`, so no established commit convention can be inferred. Use a short, imperative subject that names the change (for example, `Fix checkout coupon validation`). Pull requests should explain the user-visible behavior and implementation, list validation performed, link related work when available, and include screenshots for browser UI changes. Call out changes to `config.js`, invoice calculations, or `data/db.json` explicitly.

## Security & Configuration Tips

Review `config.js` before deployment: it contains shop/tax settings, coupon definitions, and the admin export key. The admin export returns the full database; do not expose it publicly. Treat `data/db.json` as persistent business data and avoid committing real customer or transaction information.
