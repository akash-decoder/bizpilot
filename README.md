# BizPilot

BizPilot is a dashboard for small online stores. It brings stock, orders, expenses, and competitor prices into one workspace, with a separate check for common homepage issues.

**[Open the hosted app](https://bizpilot-indol-five.vercel.app/login)** (sign-in required) · **[Run the local demo](#run-the-local-demo)** (no account or API keys)

## What you can do

| Area | What it does |
| --- | --- |
| Inventory | Add products, track stock by SKU, and import or export CSVs. |
| Orders and reporting | Record single-SKU orders and expenses. Pending orders reserve stock; completed orders count toward sales and revenue. |
| Competitor prices | Log prices manually, compare them with your catalog, and see changes between observations. |
| Website Health | Verify a store domain and check a few basics on its HTTPS homepage. |

## Run the local demo

Use **Node.js 24**. From a checkout of this repo, run:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and select **Open local demo**. Leave the Supabase variables unset for demo mode. Use sample data only: the demo stores records in this browser and does not sync or migrate them to a cloud account.

1. Create a workspace and choose its currency. The currency cannot be changed after creation.
2. Go to **Products List → Add Product**, or import the sample CSV below.
3. In **Dashboard**, record a pending order. Check that stock decreased, then complete the order in **Activity**. Completion should add to revenue without subtracting the stock a second time.
4. In **Competitor Analysis**, add two prices for the same product and competitor to see how the comparison changes.

### Sample product CSV

Import up to 500 products per batch. Imports add new SKUs; they do not update existing products.

```csv
name,sku,category,price,cost,stock
Neroli Barrier Serum,LB-104,Skincare,54,25,112
Blue Tansy Night Balm,LB-208,Skincare,55,24,8
```

## Connect Supabase

1. For a **new** Supabase project, apply the files in [`supabase/migrations`](supabase/migrations) in filename order. For an existing database, apply only migrations that have not run. Test database changes in staging first.
2. Copy [`.env.example`](.env.example) to `.env.local` and fill in:

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project publishable key, not a service-role or secret key |

3. Set the same variable names in Vercel for the intended environment and rebuild. Set Supabase Auth’s **Site URL** to the deployed app origin and allow the exact `/login` redirect URL for each deployment used by signup and password recovery.
4. Check with separate test users before rollout: verify signup and email confirmation, password recovery, a save followed by a fresh sign-in, and workspace access boundaries.

Cloud workspaces use Supabase Auth and row-level security. Owners manage workspace settings and membership. Members can manage catalog items, competitor price observations, and orders in their assigned workspaces.

### Website Health

A signed-in workspace owner saves the final HTTPS hostname in **Settings**, adds the DNS TXT record displayed in **Website Health**, then runs the check. The app checks the homepage’s HTTPS response, title, description, viewport, main heading, and image alt attributes. The check does not follow redirects or measure Core Web Vitals, crawl the site, or run on a schedule.

The browser calls `POST /api/audit?id=<workspace-uuid>` with the signed-in session. Success returns `{ checks }`; failures return `{ error }` with an HTTP error status. A report records what the app checked, not a certification of the site.

## Checks

```bash
npm test
npm run check
npm run build
npx playwright install chromium
npm run e2e
```

- `npm test`: dashboard calculations and database permissions using simulated users.
- `npm run check`: TypeScript checks without a build.
- `npm run build`: production build.
- `npm run e2e`: Playwright tests against the built app. Leave cloud settings unset for the local demo tests. Set `CHROMIUM_PATH` to use an existing Chromium binary.

**Optional staging checks:** For `npm run e2e -- tests/cloud.spec.ts`, set `BIZPILOT_TEST_URL` to a staging deployment and provide a dedicated disposable user via `BIZPILOT_TEST_EMAIL` and `BIZPILOT_TEST_PASSWORD` in the process environment. The test writes data and verifies that a fresh session can read it. Remove the disposable test user afterward. For `npm run e2e -- tests/redirects.spec.ts`, also set `NEXT_PUBLIC_SUPABASE_URL`; this checks expired-link destinations, not real email delivery.

## Code map

Built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase.

| Path | Responsibility |
| --- | --- |
| [`src/app`](src/app) | Pages, branding metadata, and HTTP routes |
| [`src/components`](src/components) | App shell, logo, and shared UI |
| [`src/features`](src/features) | Authentication, workspace state, dashboard calculations, and feature UI |
| [`src/lib`](src/lib) | Validation, data access, and adapters for demo and cloud storage |
| [`supabase/migrations`](supabase/migrations) | Database schema, constraints, and access policies |
| [`tests`](tests) | Database, reporting, and browser checks |

Before using BizPilot with real store data, verify live email delivery, domain verification, and concurrent stock edits in staging. Set up database backups and monitoring for the deployed environment.
