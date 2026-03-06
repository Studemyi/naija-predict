## Naija Predict – Tech Stack Reference

This is a practical cheat‑sheet for the core tech powering the Naija Predict MVP.

---

## 1. Next.js 14 (App Router) + React + TypeScript

### 1.1. Installation & Scripts

- Created via `setup-project.sh` (or):

```bash
npx create-next-app@latest . --ts --app --eslint
```

Common scripts (in `package.json`):

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  }
}
```

### 1.2. App Router Structure

- Root layout in `app/layout.tsx`.
- Route groups for separation:
  - `app/(marketing)/page.tsx`
  - `app/(dashboard)/markets/page.tsx`
  - `app/(dashboard)/wallet/page.tsx`

Example server component:

```tsx
// app/(dashboard)/markets/page.tsx
import { createSupabaseServerClient } from "@/lib/supabaseServer";

export default async function MarketsPage() {
  const supabase = await createSupabaseServerClient();
  const { data: markets } = await supabase
    .from("markets")
    .select("*")
    .eq("status", "open")
    .order("closes_at", { ascending: true });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Open Markets</h1>
      {/* render cards */}
      {markets?.map((m) => (
        <div key={m.id} className="rounded-lg border p-4">
          <h2 className="font-semibold">{m.title}</h2>
        </div>
      ))}
    </div>
  );
}
```

---

## 2. Supabase (PostgreSQL, Auth, Storage)

### 2.1. Client Setup (Frontend)

Install:

```bash
npm install @supabase/supabase-js @supabase/ssr
```

Create a helper in `src/lib/supabaseClient.ts`:

```ts
import { createBrowserClient } from "@supabase/ssr";

export const createSupabaseBrowserClient = () => {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error(
      "Missing Supabase env: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
    );
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
};
```

Example usage in a client component:

```tsx
"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";

export function WalletBalance() {
  const [balance, setBalance] = useState<number | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    supabase
      .from("wallets")
      .select("balance")
      .single()
      .then(({ data }) => {
        if (data) setBalance(data.balance);
      });
  }, []);

  return (
    <div>
      Balance:{" "}
      {balance !== null ? (balance / 100).toLocaleString("en-NG", { style: "currency", currency: "NGN" }) : "..."}
    </div>
  );
}
```

### 2.2. RLS & Policies (Concept)

- Enable RLS on user‑data tables.
- Example policy for `wallets`:

```sql
CREATE POLICY "Users can view own wallet"
ON public.wallets
FOR SELECT
USING (auth.uid() = user_id);
```

Admin access typically uses a service role key from backend/API routes.

---

## 3. Paystack Integration

### 3.1. Environment Variables

In `.env.local` (never commit real keys):

```env
PAYSTACK_SECRET_KEY=sk_test_xxx
PAYSTACK_PUBLIC_KEY=pk_test_xxx
PAYSTACK_WEBHOOK_SECRET=your_webhook_secret_if_configured
```

### 3.2. Initialize Transaction (API Route)

```ts
// app/api/payments/paystack/init/route.ts
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json();
  const { amount } = body; // amount in Naira

  const kobo = amount * 100;

  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      amount: kobo,
      email: body.email,
      callback_url: `${process.env.NEXT_PUBLIC_SITE_URL}/wallet/deposit/callback`
    })
  });

  const json = await res.json();
  if (!json.status) {
    return NextResponse.json(
      { error: json.message ?? "Unable to init Paystack transaction" },
      { status: 400 }
    );
  }

  return NextResponse.json({ authorization_url: json.data.authorization_url });
}
```

### 3.3. Webhook Handling

```ts
// app/api/payments/paystack/webhook/route.ts
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const bodyText = await req.text();
  const signature = req.headers.get("x-paystack-signature");

  // Optional: verify HMAC signature with PAYSTACK_WEBHOOK_SECRET
  // Then parse:
  const event = JSON.parse(bodyText);

  if (event.event === "charge.success") {
    const reference = event.data.reference;
    const amount = event.data.amount; // in kobo

    // 1. Look up pending transaction by reference.
    // 2. Ensure not already processed (idempotent).
    // 3. Credit user wallet via Supabase service role.
  }

  return NextResponse.json({ received: true });
}
```

---

## 4. Styling: Tailwind CSS

Installed via Next.js template or manually:

```bash
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

`tailwind.config.js` (example):

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#046313", // Naija green
        secondary: "#F5F5F5"
      }
    }
  },
  plugins: []
};
```

Use utility classes in components:

```tsx
export function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60"
    />
  );
}
```

---

## 5. State & Data Fetching: TanStack Query (React Query)

Install:

```bash
npm install @tanstack/react-query
```

Set up provider in `app/layout.tsx` or a separate provider component.

Example hook to load markets:

```ts
import { useQuery } from "@tanstack/react-query";
import { createSupabaseBrowserClient } from "@/lib/supabaseClient";

export function useOpenMarkets() {
  return useQuery({
    queryKey: ["open-markets"],
    queryFn: async () => {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("markets")
        .select("*")
        .eq("status", "open")
        .order("closes_at", { ascending: true });
      if (error) throw error;
      return data;
    },
    refetchInterval: 30_000
  });
}
```

---

## 6. Testing Stack

You can start with a minimal setup and expand later.

- **Unit tests**: Jest or Vitest.
- **Component tests**: React Testing Library.
- **E2E tests**: Playwright or Cypress (later).

Example `jest.config.js` snippet:

```js
module.exports = {
  testEnvironment: "jsdom",
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1"
  }
};
```

---

## 7. Sample `.env.example`

Use this as a base; copy to `.env.local`:

```env
NEXT_PUBLIC_APP_ENV=development

NEXT_PUBLIC_SITE_URL=http://localhost:3000

NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY

SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY

PAYSTACK_PUBLIC_KEY=pk_test_xxx
PAYSTACK_SECRET_KEY=sk_test_xxx
PAYSTACK_WEBHOOK_SECRET=whsec_xxx
```

---

## 8. Performance & Optimization Tips

- Use **ISR / caching** for public market lists where possible.
- Avoid N+1 queries; fetch related data in a single Supabase query.
- Index:
  - `markets(status, closes_at)`
  - `predictions(user_id, created_at)`
  - `wallet_ledger(wallet_id, created_at)`
- Keep payloads small:
  - Only select necessary columns.
  - Use pagination for long histories (predictions, ledger).

---

## 9. Deployment Cheatsheet

**Vercel**

- Connect GitHub repo.
- Add environment variables in Vercel settings.
- Set build command: `next build`, output: `.next`.

**Supabase**

- One project for each environment (dev, staging, prod).
- Apply `supabase-schema.sql` to each.
- Keep RLS policies in sync via migrations or versioned SQL files.

**Paystack**

- Use test keys in dev & staging.
- Configure webhook URL to point at:
  - `https://your-dev-domain/api/payments/paystack/webhook` (staging).
  - `https://your-prod-domain/api/payments/paystack/webhook` (production).

---

Keep this document open while you work; extend it as you add new libraries or architectural decisions.

