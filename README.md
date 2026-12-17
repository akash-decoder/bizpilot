# BizPilot

Next.js App Router, TypeScript, Tailwind and Supabase. The responsive dashboard, catalog, competitor comparisons, website reports and settings use the supplied Stitch palette, typography, raised cards, recessed controls and navigation. Fonts and icon files are bundled locally.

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

## Code map

| Path | Responsibility |
| --- | --- |
| `src/app` | App Router pages, metadata/favicon, route error fallback and HTTP handlers |
| `src/components` | App shell, brand mark and shared UI primitives |
| `src/features/auth` | Sign-in, registration, and password recovery UI |
| `src/features/workspace` | Workspace form, context, and selection/loading hook |
| `src/features/dashboard-metrics.ts` | Monthly sales, expenses and buyer metrics, computed in workspace time |
| `src/features/ProductVisuals.tsx` | Inventory image and stock badge shared by catalog and dashboard |
| `src/features/website-health` | Authenticated browser client for website reports |
| `src/lib/store.ts` | Workspace data interface shared by the demo and cloud |
| `src/lib/demo`, `src/lib/supabase` | Browser storage and Supabase data adapters, respectively |
| `src/lib/validation.ts`, `src/types` | Product validation and shared domain types |
| `supabase/migrations`, `tests` | Database constraints and permissions, migration tests and browser regressions |

### Website Health API

`POST /api/audit?id=<workspace-uuid>` takes an `Authorization: Bearer <access-token>`
header. A verified workspace owner receives `{ checks }`; failures return
`{ error }` with an HTTP error status. The route uses the signed-in user's
permissions and does not need a service-role key. Tests without cloud settings
only cover routes that do not require real authentication or DNS verification.
