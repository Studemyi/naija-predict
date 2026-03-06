# Task Plan: Product gap recommendations

Based on `docs/product-gap-analysis.md`, `docs/implementation-steps.md`, and `docs/design-system.md`.

## P0 – Launch blockers

- [x] Paystack webhook (credit wallet on success) — **already implemented**
- [x] Withdrawal: balance check at request + debit wallet on admin approve — **already implemented**
- [x] Deposit success feedback on return to wallet (`/wallet?reference=` + WalletAlerts banner)
- [x] Withdrawal form: redirect to `/wallet?error=` with mapped messages (WalletAlerts)
- [x] Duplicate dashboard / supabase-test: single `/dashboard` redirect kept; `api/supabase-test` added, returns 404 in production

## P1 – Trust and “it works”

- [x] Age gate (18+) at signup/profile; block under-18 from staking (signup DOB + API check; profile validates)
- [x] Staking limits (daily/weekly) via `getSiteSetting("stake_limit_daily_kobo")`; enforced in `/api/predictions/place`
- [x] Settlement source per market (`resolution_source` migration + admin + market detail)
- [x] Terms/risk acceptance at signup or first stake (signup checkbox + `terms_accepted_at`; profile “Accept terms” when missing)

## P2 – Engagement and retention

- [x] XP: write events (signup, profile, first deposit, prediction_placed, prediction_won) and aggregate to `user_xp_summary` (migration + triggers + webhook/API)
- [ ] Achievements: criteria checks and award (first_win, five_wins, seven_day_streak, etc.) — deferred
- [ ] Streaks: definition + computation + XP event — deferred
- [x] Level curve and progress bar on profile (and leaderboard already shows level)
- [x] Logged-in home: marketing redirects to `/markets`; dashboard merged into profile (balance, level, recent predictions, featured markets at `/profile`); `/dashboard` redirects to `/profile`

## P3 – Operations and scale

- [x] Admin: user edit (name, phone), predictions list + void single, payout table balance column — verified existing
- [ ] Notifications: in-app (and/or email) for settlement, payout, deposit — deferred
- [ ] Contact/support: real email and WhatsApp — deferred
- [x] Audit log for admin actions (migration `20260222000002_admin_audit_log.sql` + `logAdminAction` in transactions, users, predictions void/bulk-void, settle)

## P4 – Polish and growth

- [x] Featured/trending markets and volume display — verified existing
- [x] Error boundaries and loading skeletons: `(dashboard)/error.tsx`; loading.tsx for markets, wallet, profile (motion-safe:animate-pulse)
- [x] SEO and OG meta: root layout openGraph + twitter; market detail page generateMetadata with OG/twitter
- [ ] Analytics events (optional) — deferred
- [x] Design system: `prefers-reduced-motion` already in globals.css; skeletons use motion-safe:animate-pulse

## Current focus

Implementing P0 remaining → P1 → P2 (gamification) → P3 → P4.

## Review

**Completed this session**

- **P0**: Deposit success feedback (WalletAlerts + `?reference=` / `?error=`), withdrawal errors redirect to `/wallet?error=`, guarded `api/supabase-test` (404 in production).
- **P1**: Age gate (signup DOB + API check), staking limits via `getSiteSetting("stake_limit_*")`, settlement source (`resolution_source` + admin + market page), terms acceptance (signup + profile “Accept terms”). Migration `20260222000000_p1_trust_safety.sql`; `/api/predictions/place` enforces age, terms, limits; prediction form and MarketCardActions use that API.
- **P2**: XP system: migration `20260222000001_xp_system.sql` (add_xp_event, level curve, triggers for signup/profile, settlement awards prediction_won XP); webhook awards first_deposit XP; API awards prediction_placed XP. Level/XP shown on profile; logged-in users land on `/markets`; dashboard merged into profile (balance, level, recent predictions, featured markets). Achievements and streaks left for later.

**Completed (P3 + P4)**

- **P3**: Admin user edit, predictions list + void, payout balance column verified. Audit log: migration `20260222000002_admin_audit_log.sql`, `src/lib/adminAuditLog.ts`, and logging in admin transactions PATCH (withdrawal_approve/reject), users PATCH (user_edit), predictions [id] PATCH (void_prediction), bulk-void (bulk_void_predictions), settle (market_settle/market_void).
- **P4**: Dashboard error boundary `(dashboard)/error.tsx`; loading skeletons for markets, wallet, profile (`motion-safe:animate-pulse`); root layout openGraph + twitter; market detail `generateMetadata` for OG/twitter; `prefers-reduced-motion` already in globals.css, skeletons use motion-safe.

**Menu dropdown design (P4 polish)**

- UserMenu restyled to match example: two-section layout (feature items with colored icons + info links), separator, Dark mode toggle integrated inside dropdown, subtle shadow, rounded corners. ThemeToggle `dropdownRow` variant added. HeaderThemeToggle hidden when user logged in (AppHeader, DashboardTopBar).

**Elegant filter row (P4 polish)**

- MarketsView filter row redesigned: theme integration (primary/emerald), fluid dropdowns (backdrop-blur, rounded-xl, 200ms transitions), full-row layout (flex-1), elegant trigger buttons (subtle borders, primary hover/open states). Build verified.

**Next**

- ~~Run migrations on Supabase~~ — **done** (run manually in SQL Editor).
- Optional: notifications, contact/support, analytics events, achievements/streaks.
