# Money Ledger backend progress

The existing application displays the name Money Khata.

Production URL: [money-khata.netlify.app](https://money-khata.netlify.app/). Netlify is serving the Phase 3 routes. The app uses this origin for production Auth emails. The hosted Site URL and both production Auth callbacks are verified.

| Phase | Scope and acceptance criteria | Status |
| --- | --- | --- |
| 0 | Audit the source, establish a local build baseline, and document risks and the implementation plan. | COMPLETED |
| 1 | Supabase client, environment configuration and live Auth API connection verified. Cookie-aware helpers and Next.js session refresh scaffold added. | COMPLETED |
| 2 | Schema migrations, database types and RLS were verified locally. Both migrations were applied to the configured Supabase project and 19 RLS-enabled tables were verified. | COMPLETED |
| 3 | Auth routes and workspace onboarding are implemented. Hosted onboarding functions are applied. Live email and signed-in browser tests remain pending. | TESTING |
| 4 | Workspace customer reads, search, creation, author edits, visibility and switching are implemented. Archive, document access and verified financial history remain pending. | IN PROGRESS |
| 5 | Workspace-scoped lending, borrowing, initial terms and payment recording are integrated. Schedule and settlement workflows remain pending. | IN PROGRESS |
| 6 | Approve interest and rounding conventions, then implement decimal-safe accrual, effective-dated rates, allocations and settlement calculations. Verify the brief's four cases and boundary, rounding, backdated and reversal cases. | NOT STARTED |
| 7 | Atomic disbursements, repayments and allocations are integrated, including request deduplication. Accrual posting, adjustments, reversals and audit workflows remain pending. | IN PROGRESS |
| 8 | Add many-to-many source allocation and realized versus expected interest margin. Verify allocation limits, cash funding and separately tracked third-party relationships. Exclude internal allocations from customer exports. | NOT STARTED |
| 9 | Populate dashboard cards, recent transactions, monthly charts and cash flow from authorized database records. Reconcile metrics with the ledger and distinguish accrued and realized amounts. | NOT STARTED |
| 10 | Drive daily, weekly, monthly and agenda views from repayment schedules and personal reminders. Verify recurrence, custom offsets, overdue status and Asia/Kolkata date boundaries. | NOT STARTED |
| 11 | Add notification inbox, read states, preferences and device subscriptions. Use a batched Supabase Cron job and Edge Function for Web Push. Verify deduplication, denial of permission, expired subscriptions and delivery with the app closed. | NOT STARTED |
| 12 | Extend editable WhatsApp drafts to customer, loan, transaction and calendar workflows, with the requested message types. Verify phone normalization and handoff for manual sending. | NOT STARTED |
| 13 | Add customer and loan statements, receipts, interest and outstanding reports, monthly and internal financial reports, plus CSV or Excel export. Check date filters, branding, Unicode font rendering, print, sharing and privacy. | NOT STARTED |
| 14 | Verify RLS, permissions, private files, atomic writes and audit logs. Test encrypted database and file backup and restore. Review applicable lending and privacy obligations before using real records. | NOT STARTED |
| 15 | Install controls, manifest icons and a static offline fallback are implemented. Signed-in mobile workflows and push remain pending. | IN PROGRESS |

## Phase 0 audit

### Current application

The installed framework is Next.js 16.5.1 with App Router, React 19, TypeScript 5.9 and Tailwind CSS 4 plus custom CSS. Runtime dependencies also include decimal.js, jsPDF, Lucide React and Recharts. npm scripts provide dev, build, start and type checking. The project includes an npm lockfile and Tailwind PostCSS configuration.

The root route renders a client-side shell. Its eight views use React state, so switching views does not create a new URL. The other app route generates the web manifest. The project contains the following modules.

| Module | Existing behavior | Backend gap |
| --- | --- | --- |
| Dashboard | Totals, quick actions, payment counts and six-month interest chart. | Uses browser records. Needs authoritative aggregates, posted versus accrued amounts, recent transactions and cash flow. |
| Customers | Add, edit, search by name or mobile, profile, notes, summary and transaction history. A customer can have loans in both directions. | Needs workspace access, persistence, archive, richer filters and private documents. |
| Lending and borrowing | Record principal, zero or positive rates, dates, daily/monthly/yearly rates and simple or compound interest. | Needs versioned terms, repayment schedules, status and settlement. |
| Transactions | Records separate principal or interest payments in both directions. Filters by customer, type and date. Shows a per-loan running balance and receipt. | Needs posted disbursements, accruals, allocations, payment references, reversal entries and an auditable ledger. |
| Calendar and bell | Monthly grid and lists of today's, upcoming and overdue payments. Bell shows due yesterday, today and tomorrow. | Needs installment dates, more calendar views, recurring reminders, notification history and background delivery. |
| Calculator | Decimal.js calculator and loan form preview use elapsed days, a 30-day month and a 365-day year. | Production posting needs approved day-count, compounding, rounding and backdating rules. |
| Settings | Theme persists in the browser. Display name and reminder preference last for the session. JSON download exports the browser ledger. | Needs profile and workspace settings, access controls and tested backup and restore. |
| WhatsApp and PDFs | Customer-level editable WhatsApp drafts and client-generated account statements and receipts. Share falls back to download when file sharing is unavailable. | Demo phone numbers are invalid. Needs real data, additional entry points, report options and export permissions. |

`app/money-khata.tsx` owns the UI state and writes the dataset to the `money-khata-preview` localStorage key. `lib/demo.ts` seeds three customers, four loans and seven payments when the browser has no usable records. `app/components.tsx` provides shared forms and the calculator, `app/workflows.tsx` provides entry forms and actions, and `lib/finance.ts` and `lib/documents.ts` provide calculations and exports. No app API handlers, Auth integration, Supabase SDK, migrations, environment files, or Netlify config were found. The workspace has no Git metadata. The existing ignore file excludes private environment files and allows `.env.example`.

### Risks and baseline findings

- The fixed preview owner and Admin role are browser state. The visibility eye changes a label and stored field. Private customers, loans, and payments can still enter lists, totals and exports. The loan form's privacy copy overstates the current behavior. Enforce participation and parent-record visibility in RLS and test exports and aggregate queries too.
- The payment form accepts an amount above the selected component balance and the calculator then produces a negative component. Browser edits and backdated payments can revise previously computed balances and receipts. Agree on credit handling, posting dates and corrections before promoting the current logic. Financial writes need server validation, per-loan consistency under concurrent updates and stable receipt data.
- localStorage holds customer contact details, notes and amounts in plain browser-accessible data. Edits can be lost with browser storage or overwritten across tabs. Keep production records in Supabase and retain local storage only for non-sensitive preferences. If existing browser data needs migration, first review the JSON export, remove sample data, and reconcile opening amounts before an authorized import.
- The dashboard's active and overdue calculations are based on positive current loan balances and a single due date. Calendar amounts are current balances. Installment-level forecasts and booked payments require separate data and labels.
- The manifest references three missing icons. Service worker, push subscription, offline shell and mobile installation remain unverified. PDF rendering uses built-in Helvetica and replaces the rupee glyph with INR, so verify multilingual names and branding before rollout.
- Portable Node 22.17.0 was used for checks. Node and npm were unavailable on the default terminal PATH during prior setup. The previous SWC and duplicate import failures did not recur.

### Architecture to approve

Keep existing screens and form components. In Phase 1 add the Supabase client and environment validation. In Phase 3 use browser and cookie-aware server clients for sessions and protected routes. Place workspace-scoped queries and mutations behind typed feature modules as each screen is integrated. Paginate transaction reads and fetch summaries on demand.

Create tables in dependency groups. Identity uses `profiles`, `workspaces`, `workspace_members`, `workspace_invitations` and `workspace_settings`. Financial data uses `customers`, `loans`, `loan_terms`, `transactions`, `payment_allocations`, `interest_accruals`, `repayment_schedules` and `fund_allocations`. Operational data uses `reminders`, `notifications`, `notification_preferences`, `push_subscriptions`, `documents` and `audit_logs`. Use UUIDs, workspace-scoped composite foreign keys for dependent records, timestamps, indexed membership and ledger queries, and exact PostgreSQL NUMERIC amounts. Store business dates as dates and event timestamps as timestamptz.

Use database-verified workspace membership and explicit permissions for Business Owner, Manager, Accountant, Staff and Viewer. Keep Super Admin as an explicitly provisioned platform role and confirm its permitted data access in Phase 3. Apply least privilege to anonymous and authenticated database roles. Link private Storage objects to authorized document records and issue short-lived download URLs. Authoritative SQL posting functions should validate identity and amounts, serialize writes for the affected loan, use unique idempotency keys and append reversals for posted corrections. Use Decimal.js for immediate UI estimates. Confirm day count, fractional compounding, currency rounding, allocation priority and historical revisions before implementing the authoritative engine.

Use customer-scoped report data and omit internal funding, private notes and unrelated records. Keep VAPID private keys in Edge Function secrets. Plan a batched reminder job using stable deduplication keys and monitor job failures, lag and function invocations. Before production, confirm applicable lending and privacy requirements with a qualified local adviser and document consent, access, retention and incident handling.

### Hosting and zero-cost constraints

- Netlify supports Next.js App Router through its managed adapter. Use `npm run build` and the suggested `.next` publish directory, with Node 22 as the proposed build baseline. Validate adapter behavior and Auth redirects on a deploy preview. The credit-based Free plan includes 300 monthly credits with a hard cap. Track production deploys, requests, compute and bandwidth. A personal private GitHub repository fits GitHub Free and avoids Netlify's organization-private-repository plan constraint. [Next.js adapter](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) · [Build settings](https://docs.netlify.com/snippets/frameworks/nextjs-config-values/) · [Netlify pricing](https://www.netlify.com/pricing/) · [GitHub plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans)
- Supabase Free lists two active projects, 500 MB database size, 1 GB file storage, 5 GB egress plus 5 GB cached egress, 50,000 monthly active users and 500,000 Edge Function invocations. It can pause projects after a week of inactivity. Check dashboard usage, cap uploads, batch notification processing and monitor Cron runs. Plan periodic encrypted database and Storage exports with a tested restore for the free deployment. [Supabase pricing](https://supabase.com/pricing) · [Cron](https://supabase.com/docs/guides/cron) · [Backups](https://supabase.com/docs/guides/platform/backups)
- Plan email delivery separately in Phase 3. Supabase's built-in sender is intended for testing and restricts recipients. Verify a zero-cost SMTP option and its sending limits before enabling external signups and invitations. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

### Verification and handoff

- `npm run check` passed and `npm run build` exited successfully.
- Ran the production server locally. `/` and `/manifest.webmanifest` returned HTTP 200. The three manifest icon paths returned HTTP 404.
- Six calculation probes matched expected values, including 90-day simple interest, 30-day simple interest, zero interest, monthly compounding, manually split payment allocation, and reproduction of a negative interest balance on overpayment. Automatic interest-first allocation is still missing.
- The audit used source inspection, local route checks and calculation probes. Interactive browser flows and external deployment were outside the verified baseline.
- Implemented the audit and roadmap in this tracker. Application source, dependencies, setup files and databases were untouched during Phase 0. Phase 1 requires explicit plan approval and a Supabase Free project. Use the project's Connect dialog to find the URL and publishable key. Mumbai is recommended if users are primarily in India and the region is available. Configure these values locally during Phase 1. [Available regions](https://supabase.com/docs/guides/platform/regions) · [Find Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys#find-your-keys)

## Phase 1 setup

- Added the official Supabase SDK, a lazy client factory, shared configuration validation and a read-only Auth API connection check. Created `.env.example` and a blank, ignored `.env.local`. Updated the npm scripts, lockfile and setup instructions. Node.js 22 is the minimum supported by the installed SDK.
- `npm run check` and `npm run build` passed. Eight local checks covered configuration, client construction and simulated Auth API responses. The CLI returned the expected missing-configuration message against the blank local file.
- The Supabase account connection has recorded OAuth permissions. The application requires its own project URL and publishable key. No database schema or remote settings were changed.
- Verified the supplied development project using `npm run check:supabase`. The live Auth API accepted the publishable key. The initial sandboxed request could not reach Supabase and the authorized network retry succeeded.
- Installed `@supabase/ssr` and added cookie-aware browser and server clients and the Next.js 16 `proxy.ts` session refresh scaffold. TypeScript and production build passed after these changes. The homepage and manifest returned HTTP 200 on the local production server.
- A signed-in session refresh end-to-end test is pending Phase 3, when login is implemented. Phase 2 remains pending.

## Phase 2 database architecture

- Created ordered migrations covering 19 tables, UUID identity, workspace-scoped foreign keys, financial NUMERIC fields, versioned terms, repayment schedules, idempotency keys and reversal references.
- Enabled RLS on every table. Anonymous access and direct app writes are denied. Authenticated reads check current workspace membership, parent record visibility and applicable role restrictions. Invitation token hashes and push credentials have no client read grants.
- Generated TypeScript types from the migrated public schema and connected the types to the browser and server clients. Added local smoke tests and [deployment instructions](supabase/README.md).
- Applied both migrations to a fresh embedded PostgreSQL instance with Supabase Auth roles and user identity stubbed. Formally tested cross-workspace and cross-loan references, duplicate transaction keys, invalid amounts and dates, anonymous access, viewer escalation, owner visibility, private child records and membership revocation. All 19 tables had RLS and all checks passed. TypeScript checking and the production build passed. The local preview returned HTTP 200.
- Checked that the configured hosted project's public schema had no tables. Applied both migrations in a single transaction through the Supabase dashboard. The hosted verification query returned 19 tables, 19 tables with RLS enabled, and 17 explicit policies. Hosted migration history was not registered through the CLI, so reconcile it before the first linked CLI push.
- Service workflows, managed Auth accounts, private Storage and financial posting are later phases. The development preview still uses browser records.

## Phase 3 authentication and workspaces

- Added signup and email confirmation, sign-in and sign-out, password recovery, a protected workspace page, profile editing, workspace creation and switching, and single-use invitation codes. Invite acceptance requires a verified email match, and only a workspace owner can issue an invitation.
- Applied the onboarding migration on hosted Supabase and verified all four functions. Local PostgreSQL tests passed with three simulated identities across two workspaces. Tested cross-workspace isolation, invitation mismatch and reuse, role permissions, and anonymous access.
- Hosted Auth uses the default local Site URL. Use the same localhost browser session for default PKCE email callbacks. Real email delivery, signed-in browser sessions and the two-account API test are pending. A platform-wide Super Admin permission has not been enabled.
- TypeScript and production builds passed. HTTP checks confirmed the demo, sign-in, signup and reset-request pages return 200. Signed-out workspace and password update routes redirect, and a root PKCE callback forwards to the Auth confirmation route.
- Pushed Phase 3 and deployed build fix `762b248`. Netlify initially lacked the Supabase project URL and publishable key. Configured both as production environment variables and verified that the build also succeeds without Supabase values at prerender time. The production homepage and login returned HTTP 200, the workspace redirected to login, and an empty Auth callback redirected to the expected error state.
- Removed default sample records from new browser ledgers. Existing browser ledgers remove historical sample IDs on load and retain any parent records needed by user-created loans or payments. Sample-only, mixed, and dependent record tests passed.
- Routed the homepage through the protected workspace and kept the browser ledger available to signed-in users at `/ledger`. Supabase reports email authentication and signup enabled with email confirmation required. Live form submissions rejected incorrect login credentials and an invalid signup address. A successful confirmation and password sign-in require an approved test inbox.

## Workspace customers

- Customer reads, inserts and author edits are scoped to the selected workspace. The hosted migration adds authenticated column grants and row policies. Local and hosted database checks verified customer creation and editing, cross-workspace isolation and blocked viewer writes.
- Previous browser records are available as a download from dashboard Settings. Import into Supabase remains separate work.

## Workspace loans and payments

- Added atomic database functions to post loans with their initial terms and disbursement, and payments with a principal or interest allocation. The functions validate membership, visibility, dates and decimal input, and deduplicate repeated requests.
- The dashboard loads visible customers, loans and payments from the active workspace. Its existing interest and balance calculations continue to use visible records. Schedule, accrual, settlement and reversal workflows remain pending.
- Local and hosted SQL checks verified lending, borrowing, payment recording, exact amounts, repeated requests, read-only roles and cross-workspace isolation. Existing browser records were left available for download.

## Workspace access audit

- Two independently owned test workspaces verified the Supabase read and write boundaries for workspace memberships, customers, loans, repayments, allocations and invitations. A revoked member lost access. The hosted checks ran in a transaction that rolled back.
- Signed-out route checks confirmed redirects to login and private, no-store cache headers. Anonymous Supabase reads revealed no records across eight checked tables. The npm production dependency audit reported zero known advisories at the time of testing.
- Removed the app export for old browser data that had no account binding. Account- and workspace-scoped exports remain available. The selected workspace cookie is cleared on sign-out.
- Supabase Security Advisor reported leaked-password protection disabled. The test scope used database identities and signed-out live HTTP requests. Real-user email delivery and signed-in browser checks remain pending.

## Username sign-in

- Signup reserves a case-insensitive username. Existing verified accounts can choose a username in Workspace Settings. Email sign-in and recovery remain available.
- The hosted Edge Function verifies passwords through Supabase Auth and only returns session tokens after successful sign-in. The username-to-email mapping is private, and public email lookup is denied.
- Local and hosted tests passed for uniqueness, verified-email checks and lookup permissions. A simulated successful credential test verified the Edge response. Hosted negative credential tests passed. Real account email delivery and signed-in browser testing are pending.
