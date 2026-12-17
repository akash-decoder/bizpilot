# BizPilot

BizPilot helps small stores track inventory, sales, expenses and competitor prices. [Open the hosted app](https://bizpilot-indol-five.vercel.app/login) or [run the local demo](#preview).

## Release checks

The inventory migration must run before production rollout. The results below cover a local production build and the live checks explicitly identified.

| Area | Status | Evidence |
| --- | --- | --- |
| Frontend and UI | ✅ Passed locally | Browser workflows at 390 and 1440 px, branding and workspace isolation |
| Desktop performance | ✅ Passed locally | Local /login Lighthouse median 100/100 across 3 runs (89, 100, 100) |
| Mobile performance | ✅ Passed locally | Local /login Lighthouse median 93/100 across 3 runs (93, 93, 94) |
| Database and access controls | 🟡 Migration required | Simulated roles passed in PGlite. Production lacks expected_stock and original_product_id |
| Authentication | 🟡 Live account required | Auth health returned 200 and both expired-link redirects reached the correct login URL. Sign-in, recovery and persistence still need a disposable user |
| Secret scanning | ✅ Passed targeted scan | No matching private key or token patterns in source, tests, migrations or CI |
| Load testing | ✅ Local smoke test passed | 300 requests, 10 concurrent clients. No authenticated database load |
| Inventory accuracy | ✅ Regression tests passed | Competing orders, stale edits and insufficient stock tested locally |
| Sales and reporting | ✅ Regression tests passed | Deleted products, reused names, expenses, month boundaries and 10,000 sales |
| Website health scanning | 🟡 Live domain required | Six HTML checks, hostname validation and anonymous rejection passed locally. Owner TXT verification pending |
| Deployment | 🟡 Production pending | Build passed. Apply the migration and check the live workflows before promoting |

Run the local load check against the production build with `npm start -- -H 127.0.0.1 -p 3100` and `node tests/load.mjs` in another terminal. It only contacts loopback.


## Architecture

BizPilot uses the Next.js App Router, TypeScript, Tailwind and Supabase. The dashboard, catalog, competitor comparisons, homepage checks and settings share the same workspace and currency.

| Location | Responsibility |
| --- | --- |
| `src/app/` | Layout, metadata, route entry points and a retry screen for failed pages |
| `src/components/` | Application shell, navigation, brand mark, product photos, badges, buttons, metrics and dialogs |
| `src/features/auth/` | Sign-in, registration, recovery and Supabase Auth calls |
| `src/features/workspace/` | Workspace selection, loading, context and settings form |
| `src/features/products/` | Product dialog, validation, thumbnail creation and CSV conversion |
| `src/features/Dashboard.tsx`, `dashboard-metrics.ts`, `entry.ts` | Reporting UI, monthly totals and order or expense input |
| `src/features/prices.ts` | Latest and previous observations per product and competitor, shared by comparison and navigation alerts |
| `src/features/website-health/api.ts` | Session-aware browser client for homepage checks |
| `src/lib/` | Validation, CSV download, status rules and storage selection |
| `src/lib/demo/`, `src/lib/supabase/` | Browser storage and Supabase adapters |
| `src/server/` | Build configuration validation and server-side DNS and HTTPS checks |
| `supabase/migrations/`, `tests/` | Ordered database changes, authorization tests, browser workflows and local load checks |

### Working with shared components

- Use `useStore()` inside the signed-in shell. `useWorkspace` publishes a single snapshot for the current account and ignores stale loads. Call `refresh()` after a successful write. Keep unsaved form fields inside the dialog.
- Use `Button`, `Modal`, `Alert` and `Metric` from `components/UI.tsx` for shared controls. `Button` defaults to a non-submit action. Use `Picture` and `Status` from `ProductDisplay.tsx` on product rows.
- Use `lib/store.ts` for workspace and record operations. Cloud reads use pages of 200 rows. Browser writes use Web Locks where available. Demo storage has no cross-device synchronization.
- Preserve integer hundredths for monetary amounts. Group sales by workspace time zone and original product ID. When editing a product, send changed fields only and include the previous stock count if the quantity changes.

### HTTP API

`POST /api/audit?id=<workspace UUID>` accepts one workspace ID, a Supabase access token in the Authorization Bearer header and no request body. The route checks the authenticated owner and reads the saved hostname from the workspace. It verifies the TXT record, requests the final HTTPS homepage and stores the report.

A successful response has status 200 and a `checks` array. Each item has `title`, `passed` and `detail`. Errors use a JSON object with an `error` string.

| Status | Meaning |
| --- | --- |
| 400 | Invalid workspace ID, domain or address |
| 401 | Missing or invalid session |
| 403 | Owner or DNS verification failed |
| 422 | Homepage could not be fetched as supported HTML |
| 500 | Report could not be saved |
| 503 | Missing cloud configuration or unavailable upstream service |

Other reads and writes use the Supabase SDK and Data API. Row policies and column grants enforce access. Owners can insert reports directly through the Data API, so saved reports should never be used as independent proof of domain ownership.

## Preview

Use Node 24 and run `npm ci`, then `npm run dev`. Open http://localhost:3000. Without Supabase configuration, the app explicitly opens in demo mode. This uses browser storage, has no password, and is for sample data only. Signing out keeps demo data on that browser. Data does not migrate to a cloud account.

1. Open local demo, create a workspace and choose a currency. All amounts use integer hundredths. Currency is fixed for the workspace.
2. Open Products List, then Add Product. Save a name, SKU, price, cost and stock. Stock from one to nine is low. Active on this summary counts products with at least ten units.
3. Reload to verify persistence. Import up to 500 products at once using the header below. Images are cropped to 240 px square JPEG thumbnails stored in the product row.
4. Record an order from Dashboard. Enter a consistent customer ID for accurate counts. Pending orders reserve stock. Complete them in Activity. Orders contain one SKU each. Expenses are tracked separately from revenue. Repeated customers are buyers this month with multiple lifetime sales.
5. Add competing prices and update them with the same product and rival name. Manage removes individual observations. Alerts compare the latest price to your own and to the previous observation.

```csv
name,sku,category,price,cost,stock
Neroli Barrier Serum,LB-104,Skincare,54,25,112
Blue Tansy Night Balm,LB-208,Skincare,55,24,8
```

## Connect Supabase

Set both variables in the target environment before building.

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project HTTPS URL, or an HTTP loopback URL for local Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public publishable key or legacy anon key |

Leaving both empty selects demo mode. A partial configuration or unsupported key format fails startup or build. Keep server secrets out of public variables, browser code and Git. Rebuild when these values change.


Apply the SQL files in supabase/migrations in filename order once to an empty Supabase project. Copy .env.example to .env.local and set both public variables from the project URL and publishable key. Use the same names in Vercel and rebuild. Never use a service role key. Set Supabase Auth's site URL and allow the exact /login redirect on each deployment used for confirmation and reset emails.

The browser uses Supabase Auth and the Data API. RLS enforces ownership and membership, including when clients bypass the UI. Owners manage workspace settings. Add existing users to public.members by UUID through SQL. Members can manage products, competitor observations and orders. Test with two real users before rollout. Verify registration, confirmation, reset, save, sign out, sign back in and isolation across accounts.

Website Health requires a signed-in owner. Publish the displayed TXT value, then run an audit against the final HTTPS hostname. The server verifies DNS on each run, connects to a public IPv4 address with TLS and does not follow redirects. Only the homepage HTML is checked. Reports are workspace records, not independent proof of ownership. This version does not measure Core Web Vitals, crawl links or send scheduled notifications.

## Checks

- `npm run check` runs strict TypeScript with unused local and parameter checks.
- `npm test` checks migrations with simulated roles in PGlite, dashboard totals, price alerts, website checks, configuration and import cycles.
- `npx prettier --check "src/**/*.{ts,tsx,mjs}" "tests/**/*.{ts,mjs}"` checks formatting. There is no separate lint script.
- `npm run build` checks TypeScript and builds production assets.
- `npx playwright install chromium` then `npm run e2e` tests the built app without cloud keys. Set CHROMIUM_PATH for a system browser.

Use separate Supabase projects for staging and production. Before real customer onboarding, validate live email flows and DNS, add usage limits and monitoring, and plan database backups. In-app alerts are calculated on data load.

For the opt-in cloud test, set BIZPILOT_TEST_URL to a trusted BizPilot deployment and provide BIZPILOT_TEST_EMAIL and BIZPILOT_TEST_PASSWORD in the process environment for a fresh disposable user. Run `npm run e2e -- tests/cloud.spec.ts`. The test checks a successful Data API insert, signs out, opens a fresh browser session and reads back the product. Delete the disposable user afterward to cascade cleanup. Never commit credentials.

To check the signup and recovery destinations without email, set BIZPILOT_TEST_URL and NEXT_PUBLIC_SUPABASE_URL and run `npm run e2e -- tests/redirects.spec.ts`. This uses expired-link handling and does not test mailbox delivery.

## Inventory upgrade

Apply 202612170003_inventory.sql before releasing the updated client. The change adds an optimistic stock check, records product identity and SKU on new orders, and fills in those values for orders still linked to products. Rows already detached before the upgrade cannot be attributed to a specific SKU reliably. Those rows remain separate in reports. Refresh open tabs after upgrading. Cloud deletion remains paused if the product was loaded before the migration.

Product CSV exports include a bizpilot_format column for reversible spreadsheet escaping. Preserve that column when importing exports. Imports are insert-only. Duplicate SKUs reject the batch.

