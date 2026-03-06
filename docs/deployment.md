# Naija Predict – Production Deployment

This document covers environment variables, Paystack webhook setup, and production checklist for deploying Naija Predict.

---

## 1. Environment variables

Set these in your production host (e.g. Vercel Project Settings → Environment Variables):

| Variable | Description | Production |
|----------|-------------|------------|
| `NEXT_PUBLIC_APP_ENV` | `development`, `staging`, or `production` | Set to `production` |
| `NEXT_PUBLIC_SITE_URL` | Full public URL of the app (e.g. `https://naijapredict.com`) | Your production URL |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Production Supabase project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key | Production key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-only) | Production key; never expose to client |
| `PAYSTACK_PUBLIC_KEY` | Paystack public key | Live key for production |
| `PAYSTACK_SECRET_KEY` | Paystack secret key | Live key for production |
| `PAYSTACK_WEBHOOK_SECRET` | Paystack webhook signing secret | From Paystack Dashboard → Settings → Webhooks |

- **Do not** run `supabase/seed-users.sql` or `supabase/seed-markets.sql` in production unless you intend to create demo data in a dedicated demo environment.
- With `NEXT_PUBLIC_APP_ENV=production`, the route `/api/supabase-test` returns 404 and is not exposed.

---

## 2. Paystack webhook

1. In **Paystack Dashboard** go to **Settings → Webhooks**.
2. Set **Webhook URL** to: `https://<your-production-domain>/api/payments/paystack/webhook`
3. Copy the **Webhook secret** (if shown) and set it as `PAYSTACK_WEBHOOK_SECRET` in your production environment. If Paystack signs with your secret key, you can rely on `PAYSTACK_SECRET_KEY`; the app uses `PAYSTACK_WEBHOOK_SECRET` first, then falls back to `PAYSTACK_SECRET_KEY`.
4. On `charge.success`, the app credits the user’s wallet and marks the deposit transaction as success. Ensure the webhook endpoint is reachable (no firewall blocking Paystack IPs).

---

## 3. Database

- Apply `supabase-schema.sql` to your **production** Supabase project (SQL Editor or migrations).
- Do **not** run seed scripts (`seed-users.sql`, `seed-markets.sql`) in production unless you want demo data.

---

## 4. Build and lint

Before deploying, run:

```bash
npm run build
npm run lint
```

Fix any TypeScript or lint errors. Security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`) are configured in `next.config.mjs`.

---

## 5. Post-deploy checks

- [ ] Homepage and auth (login/signup) work.
- [ ] Deposit flow: init → Paystack → return to wallet; confirm webhook credits balance.
- [ ] Withdrawal: request → admin approves → wallet is debited and transaction marked success.
- [ ] Admin: Dashboard, Markets, Predictions, user edit, and payout table (with balance column) work.
- [ ] `NEXT_PUBLIC_APP_ENV=production` so `/api/supabase-test` returns 404.
