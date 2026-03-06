"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface UserDashboardLayoutProps {
  children: ReactNode;
  /** Passed from server layout - do not import AppHeader/Footer here (they use next/headers). */
  header: ReactNode;
  footer: ReactNode;
}

/**
 * Renders header + main + footer for user-facing routes.
 * Admin routes get children only (no header/footer).
 */
export function UserDashboardLayout({
  children,
  header,
  footer
}: UserDashboardLayoutProps) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) {
    return <>{children}</>;
  }
  return (
    <div className="flex min-h-screen flex-col bg-secondary text-gray-900 transition-colors duration-200 dark:bg-gray-950 dark:text-gray-100">
      {header}
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="mx-auto flex min-h-full w-full max-w-6xl flex-1 flex-col overflow-y-auto px-4 py-6">
          {children}
        </div>
      </main>
      {footer}
    </div>
  );
}
