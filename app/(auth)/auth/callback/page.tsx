"use client";

import { useEffect } from "react";
import { REDIRECT_AFTER_ERROR } from "@/lib/authRedirects";

export default function AuthCallbackPage() {
  useEffect(() => {
    // If this page is ever hit directly, just send users to login.
    // All real callback handling should go through /api/auth/callback (PKCE flow).
    window.location.href = REDIRECT_AFTER_ERROR;
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-secondary px-4 dark:bg-gray-950">
      <p className="text-sm text-gray-600 dark:text-gray-400">
        Redirecting to log in…
      </p>
    </main>
  );
}

