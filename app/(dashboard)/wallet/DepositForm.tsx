"use client";

import { useState } from "react";

const QUICK_AMOUNTS = [1000, 5000, 10000, 50000];

export function DepositForm() {
  const [amount, setAmount] = useState<string>("");

  return (
    <div id="deposit" className="rounded-lg bg-white p-4 shadow dark:bg-gray-800">
      <h2 className="heading-subsection mb-2 text-sm text-gray-900 dark:text-gray-100">
        Fund your account
      </h2>
      <p className="caption mb-3 text-gray-600 dark:text-gray-400">
        Fund your account via Paystack (card, bank transfer, USSD). Amount is
        in NGN.
      </p>
      <form
        action="/api/payments/paystack/init"
        method="post"
        className="space-y-3 text-sm"
      >
        <label htmlFor="deposit-amount" className="block text-xs font-medium text-gray-700 dark:text-gray-300">
          Amount (NGN)
        </label>
        <input
          id="deposit-amount"
          type="number"
          name="amount"
          min={500}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100"
          placeholder="e.g. 2000"
        />
        <div className="flex flex-wrap gap-2">
          {QUICK_AMOUNTS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAmount(String(a))}
              className="rounded-md border border-gray-300 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
            >
              ₦{a.toLocaleString("en-NG")}
            </button>
          ))}
        </div>
        <button
          type="submit"
          className="btn btn-primary w-full px-4 py-2"
        >
          Continue to Paystack
        </button>
        <p className="caption text-center mt-2">
          Paystack supports card, bank, USSD, and bank transfer.
        </p>
      </form>
    </div>
  );
}
