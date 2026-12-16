# Money Khata · Frontend preview

Production site: [Money Khata](https://money-khata.netlify.app/).

Use **Install app** on the sign-in screen or in dashboard Settings. On iPhone or iPad, open the site in Safari and use **Share → Add to Home Screen**. Workspace data requires an internet connection.

A mobile-friendly Next.js and TypeScript UI with Tailwind CSS and Recharts. Customers, loans, and payments save to the selected Supabase workspace.

## Run locally

1. Install Node.js 22 or newer with npm.
2. Extract this project directly into your chosen folder.
3. In that folder, run these commands.

```powershell
npm install
npm run dev
```

Open http://localhost:3000. For type and production checks, run `npm run check` and `npm run build`.

## Supabase connection

1. Open your development project in Supabase and select **Connect**.
2. Copy `.env.example` to `.env.local` in the project root.
3. Put the Project URL in `NEXT_PUBLIC_SUPABASE_URL` and the publishable key starting with `sb_publishable_` in `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Both variables can be bundled into the browser. Keep secret and service-role keys in server-only secret storage.
4. Run `npm run check:supabase`. The command checks the hosted Auth endpoint without signing in or changing records. Restart the development server after editing environment values.

The preview still uses browser records. See [the backend progress tracker](BACKEND_PROGRESS.md) for the integration roadmap.

## Accounts and workspaces

The homepage opens the workspace entry screen, or the login screen if signed out. Use `/auth` to sign up or sign in. From the dashboard, use **Settings → Workspace settings** to change the active workspace. Dashboard totals reflect the records the current user can access. Account- and workspace-scoped browser backups can be downloaded from dashboard Settings on the browser that holds them.

Choose a username at signup and verify the email address. Existing accounts can add a username under **Workspace settings → Your profile**. Sign in with a username or email and password. Password recovery uses the verified email. Username sign-in uses the `username-sign-in` Supabase Edge Function and the private username mapping migration.

For production, use `https://money-khata.netlify.app/` as the Supabase Auth Site URL. Allow `https://money-khata.netlify.app/auth/confirm` and `https://money-khata.netlify.app/auth/confirm?flow=recovery` for email callbacks. Set `MONEY_KHATA_SITE_URL` to the production URL if overriding the app default, and configure the Supabase project URL and publishable key in Netlify's environment variables.

For local testing after switching the hosted Site URL, add the two matching `http://localhost:3000/auth/confirm` callback variants to the Auth allowlist. Complete email links in the same browser that requested them when using the default Supabase PKCE templates. The built-in mail sender restricts recipients, so configure SMTP before testing external addresses.

## Main files

- `app/money-khata.tsx` contains navigation and browser state.
- `app/dashboard.tsx` contains dashboard totals and charts.
- `app/views.tsx` contains customer, account, transaction and calendar views.
- `app/workflows.tsx` contains the forms, WhatsApp preview, receipts and settings.
- `app/globals.css` contains responsive styling and themes.
- `lib/finance.ts` contains decimal interest and ledger calculations.
- `lib/demo.ts` defines browser ledger data and removes legacy sample rows while preserving user-created records.

Interest uses elapsed days and prorates monthly and yearly rates over 30 and 365 days. The ledger recalculates from the selected payment dates. WhatsApp opens a draft for a valid customer number. Sample numbers are intentionally invalid.
