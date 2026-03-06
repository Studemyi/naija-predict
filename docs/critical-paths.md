# Critical paths

Short reference for main user and system flows so future changes stay flow-aware.

## Auth and dashboard

1. **Login** → user signs in (Supabase Auth).
2. **Dashboard layout** ([app/(dashboard)/layout.tsx](app/(dashboard)/layout.tsx)) runs for every authenticated page:
   - Ensures a `users` row exists (upsert by `auth_user_id`).
   - Calls `get_or_create_wallet` so the user has a wallet.
3. From there users can access **markets**, **wallet**, **profile**, **predictions**, **leaderboards**.

Unauthenticated access to dashboard routes redirects to `/login`.

## Deposit flow

1. User submits deposit form (amount) → **POST /api/payments/paystack/init**.
2. Init route: validates user, creates `transactions` row (pending), calls Paystack initialize, redirects to Paystack checkout.
3. User pays on Paystack; Paystack sends **webhook** to **POST /api/payments/paystack/webhook**.
4. Webhook: verifies signature, finds transaction by reference, credits wallet via `adjust_wallet_balance`, marks transaction success.
5. User lands on `/wallet` (callback URL); balance and history reflect the deposit.

## Admin

- All **/api/admin/** routes use the shared **requireAdmin()** helper ([src/lib/api/auth.ts](src/lib/api/auth.ts)): same auth + `is_admin` check in one place.
- Admin UI pages (e.g. [app/(dashboard)/admin/](app/(dashboard)/admin/)) also check `is_admin` and redirect to `/markets` if not admin.

## Key modules

- **Supabase**: [src/lib/supabaseServer.ts](src/lib/supabaseServer.ts) (request-scoped, cookies), [src/lib/supabaseService.ts](src/lib/supabaseService.ts) (service role, server-only).
- **Paystack**: [src/lib/paystack.ts](src/lib/paystack.ts) (signature verification, API base URL).
- **Site settings**: [src/lib/siteSettings.ts](src/lib/siteSettings.ts) (cached per request via React `cache()`).
- **Env**: [src/lib/env.ts](src/lib/env.ts) (required env validation for integrations).
