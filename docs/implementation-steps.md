# Step-by-step: Implement and improve the new changes

Follow these steps in order to run, test, deploy, and optionally improve the app.

---

## Part 1: Run the app locally (already-built changes)

### Step 1.1 – Environment variables

1. Copy the example env file if you don’t have `.env.local` yet:
   ```bash
   cp .env.example .env.local
   ```
2. Edit `.env.local` and set **real** values (replace placeholders):
   - `NEXT_PUBLIC_SUPABASE_URL` – from Supabase project → Settings → API
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` – same place
   - `SUPABASE_SERVICE_ROLE_KEY` – same place (Project API keys; keep secret)
   - `PAYSTACK_PUBLIC_KEY` – Paystack Dashboard → API Keys (use **test** keys for local)
   - `PAYSTACK_SECRET_KEY` – test secret key
   - `PAYSTACK_WEBHOOK_SECRET` – optional for local; needed for production webhook verification
   - Leave `NEXT_PUBLIC_APP_ENV=development` and `NEXT_PUBLIC_SITE_URL=http://localhost:3000` for local

### Step 1.2 – Database

1. Open your **Supabase** project → **SQL Editor**.
2. Run the full contents of **`supabase-schema.sql`** (if you haven’t already).
3. (Optional) For demo data locally, run in this order:
   - **`supabase/seed-markets.sql`**
   - **`supabase/seed-users.sql`**  
   Demo login: any email from the seed (e.g. `chidi.okechukwu@demo.naijapredict.com`) with password `Demo123!`

### Step 1.3 – Start the app

```bash
npm install
npm run dev
```

Open **http://localhost:3000**. You should see the landing page; log in and go to `/markets`, `/wallet`, and (as admin) `/admin`.

---

## Part 2: Test the new features locally

### Step 2.1 – Withdrawal balance check

1. Log in as a user with **low or zero** wallet balance.
2. Go to **Wallet** → enter an amount **greater** than your balance → submit withdrawal.
3. You should get an error like **“Insufficient balance”** and no new pending withdrawal.

### Step 2.2 – Admin payouts (withdrawal approval + balance column)

1. Log in as a user, add balance (e.g. via deposit or manual DB update for testing), then request a withdrawal (amount, bank details).
2. Log in as an **admin** user (or make your user admin in Supabase: `users.is_admin = true`).
3. Go to **Admin** (or **Dashboard** in the admin nav).
4. In **Pending withdrawals** you should see: **User**, **Amount**, **Balance**, **Bank**, **Requested**, **Actions**.
5. Click **Mark paid**. Refresh; the withdrawal should show as processed and the user’s wallet balance should be **reduced** by that amount.

### Step 2.3 – Admin user edit

1. As admin, on the same Admin page scroll to **Users & activity**.
2. Click **Edit** for a user.
3. Change **Display name** and/or **Phone** → **Save**. Refresh; the table should show the new values.

### Step 2.4 – Admin predictions and void

1. As admin, open **Admin** nav → **Predictions**.
2. Use the **Status / Market / User** filters.
3. For a **pending** prediction, click **Void**. Confirm; the prediction should become **voided** and the user’s wallet should be **refunded** the stake.

### Step 2.5 – Paystack deposit (webhook) – local

- Paystack **cannot** send webhooks to `localhost`. So locally:
  - Deposits will stay **pending** and the wallet will **not** be credited until the webhook runs.
- To test the full flow locally you’d need a tunnel (e.g. ngrok) and to point Paystack’s webhook URL to that tunnel. For most people it’s easier to test the webhook **after** deploying to a public URL (see Part 3).

---

## Part 3: Deploy to production

### Step 3.1 – Build and lint

On your machine:

```bash
npm run build
npm run lint
```

Fix any errors before deploying.

### Step 3.2 – Host and env (e.g. Vercel)

1. Deploy the app (e.g. connect the repo to **Vercel** and deploy).
2. In the host’s **Environment variables**, set **all** variables from **`docs/deployment.md`** for **production**:
   - `NEXT_PUBLIC_APP_ENV=production`
   - `NEXT_PUBLIC_SITE_URL=https://your-domain.com`
   - Supabase **production** URL and keys
   - Paystack **live** keys (when you’re ready for real money)
   - `PAYSTACK_WEBHOOK_SECRET` (from Paystack after setting the webhook URL)

### Step 3.3 – Paystack webhook (production)

1. Paystack Dashboard → **Settings → Webhooks**.
2. **Webhook URL**: `https://your-domain.com/api/payments/paystack/webhook`
3. Save; if Paystack shows a **secret**, set it as `PAYSTACK_WEBHOOK_SECRET` in your host and redeploy if needed.
4. After a successful **deposit** in production, the webhook will run and the user’s wallet should be credited automatically.

### Step 3.4 – Database (production)

1. Use a **separate** Supabase project for production (or the same one if you’re not using it for dev).
2. Run **`supabase-schema.sql`** in that project’s SQL Editor (if not already applied).
3. **Do not** run `seed-users.sql` or `seed-markets.sql` in production unless you want demo data there.

### Step 3.5 – Post-deploy checks

Use the list in **`docs/deployment.md`** (e.g. homepage, auth, deposit → webhook credits balance, withdrawal approval debits wallet, admin pages and payout table).

---

## Part 4: Optional improvements (from product gap analysis)

These are **next** improvements, not required to run what’s already built. Do them in whatever order fits your priorities.

### High impact

1. **Deposit success feedback**  
   After the user returns from Paystack to `/wallet`, read the transaction by `reference` (e.g. from query or session) and show a clear “Deposit successful” or “Deposit failed” message (banner or toast).

2. **Paystack webhook for local testing**  
   Use **ngrok** (or similar): run `ngrok http 3000`, set Paystack webhook URL to the ngrok URL + `/api/payments/paystack/webhook`, and test deposit → wallet credit locally.

3. **Withdrawal form feedback**  
   When the withdrawal **request** returns 400 (e.g. insufficient balance), the form currently does a full-page submit and may show JSON. Either:
   - Submit via JavaScript (`fetch`) and show the error message on the same page, or  
   - Redirect back to `/wallet?error=insufficient_balance` and display the message there.

### Trust and safety

4. **Age gate (18+)**  
   At signup or profile: require **date of birth**, validate age ≥ 18, and block under-18 from placing stakes (or block signup).

5. **Staking limits**  
   Add a config (e.g. in `site_settings` or env): daily and/or weekly max total stake per user. In `place_prediction` (or the API that calls it), check the user’s stake sum for the period and reject if over the limit.

6. **Settlement source per market**  
   Add a field (e.g. `resolution_source` or `settlement_notes`) to `markets` and show it on the market page and in admin so users know how the result was determined.

### Engagement (gamification)

7. **XP and leaderboards**  
   The schema has `xp_events` and `user_xp_summary` but nothing writes to them yet. Implement:
   - On signup, profile completion, first deposit, `place_prediction`, and when a prediction is settled as won: insert into `xp_events` and update `user_xp_summary` (via trigger, cron, or API).
   - Then the existing leaderboard page will show real data.

8. **Achievements**  
   Implement logic that checks achievement criteria (e.g. first_win, five_wins, seven_day_streak) and inserts into `user_achievements` and awards XP.

### Polish

9. **Error and loading states**  
   Add `error.tsx` (and optionally `global-error.tsx`) in the app router, and skeleton loaders for markets list, wallet, and profile.

10. **Contact / support**  
    Replace the placeholder **Contact** page with real support email and/or WhatsApp link (and optional help centre URL).

---

## Quick reference

| Goal                         | Where to look / what to do                                      |
|-----------------------------|------------------------------------------------------------------|
| Run locally                 | Part 1: `.env.local`, Supabase schema (+ optional seeds), `npm run dev` |
| Test withdrawals / admin    | Part 2: Wallet, Admin dashboard, Admin → Predictions, void       |
| Deploy                      | Part 3: Build/lint, host env, Paystack webhook URL, DB, checks   |
| Full deployment details     | **`docs/deployment.md`**                                        |
| Product gaps and roadmap    | **`docs/product-gap-analysis.md`**                              |

If you tell me your current step (e.g. “I’m on Step 1.2” or “I want to add the age gate”), I can give exact code or SQL for that step next.
