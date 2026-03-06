"use client";

import Link from "next/link";

type HeroCtaBarProps = {
  allowSignups: boolean;
  maintenanceMode: boolean;
};

export function HeroCtaBar({
  allowSignups,
  maintenanceMode
}: HeroCtaBarProps) {
  return (
    <div className="mt-6 max-w-xl space-y-4">
      <div className="rounded-2xl border border-gray-200 bg-white p-2 shadow-[0_18px_45px_rgba(15,23,42,0.08)] backdrop-blur dark:border-gray-700 dark:bg-gray-900 dark:shadow-none sm:p-2.5">
        <form
          action="/markets"
          method="get"
          className="flex items-center gap-3 px-3 py-1"
        >
          <svg
            className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            type="search"
            name="q"
            placeholder='Search: "Will fuel price drop before June?"'
            className="h-10 flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none dark:text-gray-100 dark:placeholder:text-gray-500"
            aria-label="Search markets"
          />
          {!maintenanceMode && allowSignups && (
            <Link
              href="/signup"
              className="btn-cta-primary shrink-0 shadow-primary-glow"
            >
              Start predicting
            </Link>
          )}
          {!maintenanceMode && !allowSignups && (
            <span className="shrink-0 rounded-full bg-gray-100 px-4 py-2 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-400">
              Signups temporarily closed
            </span>
          )}
          {maintenanceMode && (
            <span className="shrink-0 rounded-full bg-amber-50 px-4 py-2 text-sm text-amber-800 ring-1 ring-amber-200 dark:bg-amber-900/30 dark:text-amber-200 dark:ring-amber-700">
              Maintenance mode
            </span>
          )}
        </form>
      </div>
      <div className="space-y-0.5 px-1">
        <p className="body">
          {maintenanceMode
            ? "We are currently in maintenance mode. Some actions may be temporarily disabled."
            : !allowSignups
              ? "Signups are temporarily closed. Check back later."
              : "No card required. Create your Vantage NG account in under 60 seconds. Fund with card, bank transfer, or USSD via Paystack."}
        </p>
      </div>
    </div>
  );
}
