# Adding Apple Pay and Other Payment Providers

## Current setup

Deposits use **Paystack**: the app calls `/api/payments/paystack/init` and redirects users to Paystack’s hosted page, where they can pay by card, bank, USSD, etc. The same flow can show **Apple Pay** and other methods once they’re enabled and (for Apple Pay) configured.

---

## 1. Apple Pay (via Paystack)

Paystack supports Apple Pay in Nigeria. It can appear on the **same Paystack redirect** you already use, or you can add a dedicated “Pay with Apple Pay” experience on your site.

### Option A: Use the existing “Continue to Paystack” flow

1. **Paystack Dashboard**
   - Go to [Paystack Dashboard](https://dashboard.paystack.com) → **Settings** → **Preferences**.
   - Under **Accept payments via**, enable **Apple Pay**.
   - If you want international Apple Pay users to pay, enable **International payments** (and complete any required verification).

2. **Domain (for Paystack-hosted page)**  
   No extra domain setup is needed for the default redirect. Paystack’s page will show Apple Pay when the customer is on a supported device/browser and it’s enabled in your dashboard.

3. **Your app**  
   No code change required. When users click “Continue to Paystack”, the Paystack page will list all enabled methods (card, bank, USSD, Apple Pay, etc.) according to dashboard settings.

### Option B: “Pay with Apple Pay” on your own site

If you want an explicit Apple Pay button on your wallet/deposit page (instead of only on Paystack’s page):

1. **Dashboard**
   - Same as Option A: enable Apple Pay and international payments if needed.

2. **Register your domain with Paystack**
   - In Dashboard: **Settings** → **Apple Pay** (or the Apple Pay section).
   - Register the domain(s) you use (e.g. `yourdomain.com`).
   - Paystack will give you an **Apple Pay domain verification file**. Put it at:
     - `https://yourdomain.com/.well-known/apple-developer-merchantid-domain-association`
   - In Next.js you can do this by placing the file in `public/.well-known/` (e.g. `public/.well-known/apple-developer-merchantid-domain-association`).

3. **Implement the Apple Pay flow**
   - Use Paystack’s **Apple Pay API** (e.g. [Apple Pay API](https://paystack.com/docs/payments/apple-pay)) to create a session and then charge or initialize a transaction from your frontend.
   - This usually involves:
     - Loading Paystack’s Apple Pay JS on your page.
     - Creating an Apple Pay session with amount and currency.
     - On payment completion, calling your backend to record the deposit (or to confirm with Paystack and then credit the wallet via your existing webhook or a dedicated endpoint).

The backend can reuse the same **wallet-credit** logic you use in `/api/payments/paystack/webhook`: create/update transaction and call `adjust_wallet_balance` so the wallet and ledger stay in sync.

---

## 2. Other Paystack channels (card, bank, USSD, bank transfer)

The Paystack **Transaction Initialize** API accepts an optional `channels` array. If you **don’t** send it, Paystack shows all methods enabled in your dashboard. If you **do** send it, only those channels are offered.

Example channels: `card`, `bank`, `ussd`, `bank_transfer`, `qr`, `mobile_money`, `eft`.

The app’s init route can be updated to pass `channels` so you control which options appear (see comment in `app/api/payments/paystack/init/route.ts`). Apple Pay is controlled by the dashboard and by domain registration; it is not a separate `channels` value in the initialize request.

---

## 3. Other payment providers (e.g. Flutterwave, Stripe)

To support a **second** provider (e.g. Flutterwave) alongside Paystack:

1. **New init route**
   - Add e.g. `app/api/payments/flutterwave/init/route.ts`.
   - It should: validate the user and amount, create a pending `transactions` row with `provider: "flutterwave"` and a unique `provider_reference`, call Flutterwave’s API to get a payment link or redirect URL, then redirect the user.

2. **New webhook (or redirect callback)**
   - Add e.g. `app/api/payments/flutterwave/webhook/route.ts` (or a callback route).
   - On success: find the transaction by `provider_reference`, set status to success, then credit the wallet using the same pattern as in `app/api/payments/paystack/webhook/route.ts` (e.g. call `adjust_wallet_balance` and update the transaction).

3. **Wallet UI**
   - On the wallet/deposit page, add a second option (e.g. “Pay with Flutterwave” or a tab “Paystack / Flutterwave”) that POSTs to the new init route instead of `/api/payments/paystack/init`.

4. **Environment variables**
   - Add the new provider’s keys (e.g. `FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_WEBHOOK_SECRET`) and use them in the new routes.

This way, all deposits (Paystack, Apple Pay, or another provider) end up in the same `transactions` table and wallet balance, with `provider` and `provider_reference` indicating the source.

---

## Summary

| Goal | What to do |
|------|------------|
| **Apple Pay on Paystack redirect** | Enable Apple Pay (and international payments if needed) in Paystack Dashboard; no app code change. |
| **Apple Pay on your site** | Register domain in Paystack, host verification file under `.well-known/`, implement Apple Pay flow with Paystack’s Apple Pay API and reuse your wallet-credit logic. |
| **Limit/choose Paystack channels** | Pass `channels` (e.g. `["card","bank","ussd","bank_transfer"]`) in the Paystack Transaction Initialize request. |
| **Another provider (e.g. Flutterwave)** | Add init route, webhook/callback route, and wallet UI option; reuse existing wallet-credit and transaction logic. |
