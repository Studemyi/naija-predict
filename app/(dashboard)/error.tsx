"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function DashboardError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-12 text-center">
      <h1 className="heading-page text-primary">Something went wrong</h1>
      <p className="body text-gray-600 dark:text-gray-400">
        We couldn’t load this page. You can try again or go back to markets.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="btn btn-primary px-4 py-2"
        >
          Try again
        </button>
        <Link href="/markets" className="btn btn-secondary px-4 py-2">
          Go to markets
        </Link>
      </div>
    </div>
  );
}
