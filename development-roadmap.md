## Naija Predict – Development Roadmap (Approx. 8–10 Weeks)

This roadmap assumes 1–2 developers working part‑time to full‑time.  
Adjust scope and timing based on your capacity.

Use the checkboxes to track progress.

---

## Week 1 – Project Bootstrap & Foundations

- [ ] **Repo & Tooling**
  - [ ] Initialize Git repository and connect to GitHub.
  - [ ] Run `bash setup-project.sh` (or follow equivalent manual steps).
  - [ ] Configure ESLint, Prettier, TypeScript strict mode.
  - [ ] Set up basic CI (GitHub Actions) for lint + typecheck.

- [ ] **Environment & Secrets**
  - [ ] Create Supabase project.
  - [ ] Run `supabase-schema.sql` in Supabase SQL editor.
  - [ ] Create Paystack test account and keys.
  - [ ] Configure `.env.local` and Vercel environment variables.

- [ ] **Base UI & Layout**
  - [ ] Implement root layout and theme (light/dark optional).
  - [ ] Add basic navigation shell (home, markets, wallet, profile).
  - [ ] Create shared components: `Button`, `Input`, `Card`, `Modal`, `Toast`.

---

## Week 2 – Auth, Profiles & Basic KYC

- [ ] **Supabase Auth Integration**
  - [ ] Add email/password signup & login using Supabase.
  - [ ] Implement magic‑link / OTP login (optional but recommended).
  - [ ] Handle auth state on client (React hooks + Supabase client).
  - [ ] Protect authenticated routes (markets, wallet, profile).

- [ ] **User Profiles**
  - [ ] On first login, create `users` row linked to `auth.users`.
  - [ ] Implement profile page:
    - [ ] Display name.
    - [ ] Phone number.
    - [ ] Date of birth.
    - [ ] Country (default `NG` but editable).
  - [ ] Add server‑side validation for age (18+).

- [ ] **KYC Basics**
  - [ ] Create `user_kyc` table UI for optional BVN/NIN and ID upload URL.
  - [ ] Add admin view to inspect KYC entries (no automated verification yet).

---

## Week 3 – Wallets, Ledger & Transactions (Core)

- [ ] **Wallet & Ledger Backend**
  - [ ] Implement Supabase SQL functions / RPC for:
    - [ ] Creating wallet on user creation.
    - [ ] Getting wallet balance.
    - [ ] Creating ledger entries in a transaction.
  - [ ] Ensure RLS policies restrict wallets and ledger to owner or admin.

- [ ] **Transactions Table**
  - [ ] Implement structure for deposit/withdrawal intents.
  - [ ] Expose a Supabase view or query pattern for a user’s transaction history.

- [ ] **Wallet UI**
  - [ ] Wallet overview (balance, recent transactions).
  - [ ] Basic deposit and withdrawal forms (without Paystack integration yet).
  - [ ] Clear labels that deposits/withdrawals are simulated in test mode.

---

## Week 4 – Paystack Integration (Deposits)

- [ ] **Backend Integration**
  - [ ] Add `POST /api/payments/paystack/init`:
    - [ ] Validates amount and user auth.
    - [ ] Creates `transactions` row (`deposit`, `pending`).
    - [ ] Calls Paystack init endpoint and returns authorization URL.
  - [ ] Add `POST /api/payments/paystack/webhook`:
    - [ ] Verifies signature.
    - [ ] Confirms transaction via Paystack verify endpoint.
    - [ ] Marks `transactions` row as `success` / `failed`.
    - [ ] Calls wallet ledger function to credit wallet.

- [ ] **Frontend Flow**
  - [ ] Deposit form:
    - [ ] Allows user to enter NGN amount.
    - [ ] Calls init API and redirects to Paystack checkout.
  - [ ] Post‑checkout landing page:
    - [ ] Reads Paystack reference and status (optional).
    - [ ] Shows result based on `transactions` table.

- [ ] **Testing**
  - [ ] Test success, failure, and canceled scenarios with Paystack test keys.
  - [ ] Confirm idempotent handling of duplicate webhook events.

---

## Week 5 – Markets & Predictions (Core Product)

- [ ] **Market Management (Backend)**
  - [ ] Implement `markets` and `market_outcomes` CRUD operations:
    - [ ] Create & edit markets (admin only).
    - [ ] Change status: `draft` → `open` → `closed` → `settled` / `voided`.
  - [ ] Add RLS policies so only admins can modify markets, users can only read `open`/`closed`/`settled` markets.

- [ ] **Market Listing UI**
  - [ ] Home feed of featured/open markets.
  - [ ] Market details page:
    - [ ] Outcomes and odds.
    - [ ] Countdown to close time.
    - [ ] Min/max stake message.

- [ ] **Prediction Placement**
  - [ ] Implement RPC / server function to:
    - [ ] Validate market is `open` and not expired.
    - [ ] Validate stake amount within min/max and user limits.
    - [ ] Atomically:
      - [ ] Debit wallet.
      - [ ] Create prediction record.
  - [ ] UI form to place prediction and display potential payout.
  - [ ] Display prediction history for each user.

---

## Week 6 – Settlement, Payouts & Voiding

- [ ] **Settlement Logic**
  - [ ] Admin UI to:
    - [ ] Close market manually.
    - [ ] Select winning outcome.
    - [ ] Confirm settlement (with warning dialog).
  - [ ] Backend process to:
    - [ ] Mark winning outcome.
    - [ ] For each prediction:
      - [ ] Mark as `won` / `lost`.
      - [ ] Credit winner wallet (principal + profit) via ledger.
    - [ ] Update market status to `settled`.

- [ ] **Voided Markets**
  - [ ] Admin option to mark a market as `voided`.
  - [ ] Backend logic:
    - [ ] Refund all stakes as ledger credits.
    - [ ] Mark predictions as `voided`.

- [ ] **Testing**
  - [ ] Unit tests for payout math and rounding.
  - [ ] Manual tests with small sample data.

---

## Week 7 – Gamification: XP, Levels, Achievements

- [ ] **XP System**
  - [ ] Implement `xp_events` table writes for:
    - [ ] Signup.
    - [ ] Profile completion.
    - [ ] First deposit.
    - [ ] Prediction placed.
    - [ ] Prediction won.
  - [ ] Implement DB function / cron job / trigger to:
    - [ ] Aggregate `xp_events` into `user_xp_summary`.
  - [ ] Define level thresholds and store them in config table or static code.

- [ ] **Achievements**
  - [ ] Seed sample achievements in `achievements` table.
  - [ ] Implement detection logic (via triggers, scheduled jobs, or background processing).
  - [ ] When criteria met, insert into `user_achievements` and award XP bonus.

- [ ] **Gamification UI**
  - [ ] Profile page panel:
    - [ ] Display level, XP progress bar, next level XP.
    - [ ] List unlocked achievements.
  - [ ] Notification/toast system:
    - [ ] Show congrats messages on level‑up or new achievement.

---

## Week 8 – Leaderboards, Polish & Safety Controls

- [ ] **Leaderboards**
  - [ ] Implement weekly and all‑time XP leaderboard views:
    - [ ] Precompute rankings in a materialized view or scheduled job.
  - [ ] UI pages/tabs for leaderboards with Nigerian‑centric design (avatars, flags, etc.).

- [ ] **Safety & Limits**
  - [ ] Implement per‑user daily/weekly staking limit checks.
  - [ ] Add clear warning messages about risks and responsible use.

- [ ] **UI/UX Polish**
  - [ ] Improve responsive design for mobile.
  - [ ] Add skeleton loaders and optimistic UI where appropriate.
  - [ ] Add helpful empty states (no markets, no predictions, etc.).

---

## Week 9 – Testing, Hardening & Monitoring

- [ ] **Automated Tests**
  - [ ] Unit tests for:
    - [ ] Wallet operations.
    - [ ] Prediction placement.
    - [ ] Settlement and payouts.
    - [ ] XP aggregation.
  - [ ] API integration tests for:
    - [ ] Paystack webhook handling.
    - [ ] Market settlement endpoints.

- [ ] **Manual QA**
  - [ ] Cross‑browser testing (Chrome, Safari, Edge).
  - [ ] Mobile device testing.
  - [ ] High‑level performance checks (markets loading time, dashboard speed).

- [ ] **Monitoring**
  - [ ] Add basic error tracking (Sentry or similar).
  - [ ] Add logging around payment and settlement events.

---

## Week 10 – Beta Launch & Iteration

- [ ] **Staging → Production**
  - [ ] Deploy to production Vercel project.
  - [ ] Point production domain.
  - [ ] Configure production Supabase project and run schema.
  - [ ] Switch Paystack to live keys.

- [ ] **Beta Launch**
  - [ ] Invite small cohort of early Nigerian users.
  - [ ] Monitor metrics:
    - [ ] User signups.
    - [ ] First deposits.
    - [ ] Predictions per user.
    - [ ] Error logs and bug reports.

- [ ] **Iteration**
  - [ ] Prioritize bugs and UX issues from early users.
  - [ ] Adjust markets and categories based on engagement.
  - [ ] Tune XP rewards and level curve.

---

## Ongoing: Backlog Ideas (Post‑MVP)

- [ ] Native mobile apps using React Native or Flutter consuming the same APIs.
- [ ] Advanced market types (spreads, over/under, multi‑outcome combos).
- [ ] Social features (friends, following, sharing tickets).
- [ ] Deeper KYC/AML integration with third‑party providers.
- [ ] Referral rewards and promo campaigns.

Use this roadmap as a living document; update tasks and weeks as your real‑world constraints evolve.

