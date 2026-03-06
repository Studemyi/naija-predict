#!/usr/bin/env bash

set -euo pipefail

echo "=== Naija Predict – Project Setup ==="

# Project directory name.
# When called non-interactively (e.g. from CI or scripts), pass the name as
# the first argument or it will default to \"naija-predict\".
PROJECT_NAME_DEFAULT=\"naija-predict\"
PROJECT_NAME=\"${1:-$PROJECT_NAME_DEFAULT}\"

if [ ! -d "$PROJECT_NAME" ]; then
  echo "Creating project directory: $PROJECT_NAME"
  mkdir -p "$PROJECT_NAME"
fi

cd "$PROJECT_NAME"

echo "Working in: $(pwd)"

if [ ! -f "package.json" ]; then
  echo "Initializing Next.js + TypeScript app..."
  npx create-next-app@latest . --ts --app --eslint --tailwind --use-npm --src-dir --import-alias "@/*"
else
  echo "package.json already exists, skipping create-next-app."
fi

echo "Installing additional dependencies..."
npm install @supabase/supabase-js @supabase/ssr @tanstack/react-query

echo "Setting up basic src structure..."
mkdir -p src/lib src/components src/hooks

if [ ! -f ".env.example" ]; then
  cat > .env.example << 'EOF'
NEXT_PUBLIC_APP_ENV=development

NEXT_PUBLIC_SITE_URL=http://localhost:3000

NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY

SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY

PAYSTACK_PUBLIC_KEY=pk_test_xxx
PAYSTACK_SECRET_KEY=sk_test_xxx
PAYSTACK_WEBHOOK_SECRET=whsec_xxx
EOF
  echo "Created .env.example"
fi

mkdir -p supabase
if [ -f "../supabase-schema.sql" ] && [ ! -f "supabase/supabase-schema.sql" ]; then
  cp ../supabase-schema.sql supabase/supabase-schema.sql
  echo "Copied supabase-schema.sql into supabase/ directory."
fi

echo "Adding basic Supabase client helper..."
cat > src/lib/supabaseClient.ts << 'EOF'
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
EOF

echo "Adding simple wallet balance component..."
cat > src/components/WalletBalance.tsx << 'EOF'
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

  if (balance === null) {
    return <div className="text-sm text-gray-500">Loading wallet...</div>;
  }

  return (
    <div className="rounded-md bg-primary/5 px-3 py-2 text-sm font-medium text-primary">
      Balance:{" "}
      {(balance / 100).toLocaleString("en-NG", {
        style: "currency",
        currency: "NGN",
      })}
    </div>
  );
}
EOF

echo "Setup complete."
echo ""
echo "Next steps:"
echo "1) Copy .env.example to .env.local and fill in your keys."
echo "2) Run: npm run dev"
echo "3) Apply supabase/supabase-schema.sql in your Supabase project."

