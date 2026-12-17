# BizPilot

## Release checks

The inventory migration must run before production rollout. The results below cover a local production build and the live checks explicitly identified.

| Area | Status | Evidence |
| --- | --- | --- |
| Frontend and UI | ✅ Passed locally | Browser workflows at 390 and 1440 px, branding and workspace isolation |
| Desktop performance | ✅ Passed locally | Lighthouse desktop 100/100 on /login |
| Mobile performance | ✅ Passed locally | Lighthouse mobile 95/100 on /login |
| Database and access controls | 🟡 Migration required | Simulated roles passed in PGlite. Production lacks expected_stock and original_product_id |
| Authentication | 🟡 Live account required | Auth health returned 200 and both expired-link redirects reached the correct login URL. Sign-in, recovery and persistence still need a disposable user |
| Secret scanning | ✅ Passed targeted scan | No matching private key or token patterns in source, tests, migrations or CI |
| Load testing | ✅ Local smoke test passed | 300 requests, 10 concurrent clients. No authenticated database load |
| Inventory accuracy | ✅ Regression tests passed | Competing orders, stale edits and insufficient stock tested locally |
| Sales and reporting | ✅ Regression tests passed | Deleted products, reused names, expenses, month boundaries and 10,000 sales |
| Website health scanning | 🟡 Live domain required | Six HTML checks, hostname validation and anonymous rejection passed locally. Owner TXT verification pending |
| Deployment | 🟡 Production pending | Build passed. Apply the migration and check the live workflows before promoting |

Run the local load check against the production build with `npm start -- -H 127.0.0.1 -p 3100` and `node tests/load.mjs` in another terminal. It only contacts loopback.


Next.js App Router, TypeScript, Tailwind and Supabase. The responsive dashboard, catalog, competitor comparisons, website reports and settings use the supplied Stitch palette, typography, raised cards, recessed controls and navigation. Fonts and SVG icons are bundled locally.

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

Apply the SQL files in supabase/migrations in filename order once to an empty Supabase project. Copy .env.example to .env.local and set both public variables from the project URL and publishable key. Use the same names in Vercel and rebuild. Never use a service role key. Set Supabase Auth's site URL and allow the exact /login redirect on each deployment used for confirmation and reset emails.

The browser uses Supabase Auth and the Data API. RLS enforces ownership and membership, including when clients bypass the UI. Owners manage workspace settings. Add existing users to public.members by UUID through SQL. Members can manage products, competitor observations and orders. Test with two real users before rollout. Verify registration, confirmation, reset, save, sign out, sign back in and isolation across accounts.

Website Health requires a signed-in owner. Publish the displayed TXT value, then run an audit against the final HTTPS hostname. The server verifies DNS on each run, connects to a public IPv4 address with TLS and does not follow redirects. Only the homepage HTML is checked. Reports are workspace records, not independent proof of ownership. This version does not measure Core Web Vitals, crawl links or send scheduled notifications.

## Checks

- `npm test` runs the migration and authorization checks in PGlite with simulated auth identities.
- `npm run build` checks TypeScript and builds production assets.
- `npx playwright install chromium` then `npm run e2e` tests the built app without cloud keys. Set CHROMIUM_PATH for a system browser.

Use separate Supabase projects for staging and production. Before real customer onboarding, validate live email flows and DNS, add usage limits and monitoring, and plan database backups. In-app alerts are calculated on data load.

For the opt-in cloud test, set BIZPILOT_TEST_URL to a trusted BizPilot deployment and provide BIZPILOT_TEST_EMAIL and BIZPILOT_TEST_PASSWORD in the process environment for a fresh disposable user. Run `npm run e2e -- tests/cloud.spec.ts`. The test checks a successful Data API insert, signs out, opens a fresh browser session and reads back the product. Delete the disposable user afterward to cascade cleanup. Never commit credentials.

To check the signup and recovery destinations without email, set BIZPILOT_TEST_URL and NEXT_PUBLIC_SUPABASE_URL and run `npm run e2e -- tests/redirects.spec.ts`. This uses expired-link handling and does not test mailbox delivery.

## Inventory upgrade

Apply 202612170003_inventory.sql before releasing the updated client. The change adds an optimistic stock check, records product identity and SKU on new orders, and fills in those values for orders still linked to products. Rows already detached before the upgrade cannot be attributed to a specific SKU reliably. Those rows remain separate in reports. Refresh open tabs after upgrading. Cloud deletion remains paused if the product was loaded before the migration.

Product CSV exports include a bizpilot_format column for reversible spreadsheet escaping. Preserve that column when importing exports. Imports are insert-only. Duplicate SKUs reject the batch.

