"use client";

import { usePathname } from "next/navigation";
import type { DashboardLayoutProps } from "./DashboardLayout";

/**
 * For admin routes: renders children with a container (admin layout has its own AdminSidebar).
 * For user-facing routes: renders children only (parent layout provides AppHeader + Footer).
 */
export function DashboardLayoutWrapper({
  children,
  ...layoutProps
}: DashboardLayoutProps) {
  const pathname = usePathname();
  // Admin routes need a container but not AppHeader/Footer (admin layout provides sidebar)
  if (pathname?.startsWith("/admin")) {
    return (
      <div className="flex min-h-screen flex-1 flex-col bg-[#F8F9FB] text-gray-900 dark:bg-gray-950 dark:text-gray-100">
        {children}
      </div>
    );
  }
  // User routes: render children only (parent provides AppHeader + Footer)
  return <>{children}</>;
}
