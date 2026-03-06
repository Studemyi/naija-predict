"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeaderSearch } from "@/components/HeaderSearch";
import { UserMenu } from "@/components/UserMenu";
import { ViewTabs } from "./ViewTabs";

const PATH_LABELS: Record<string, string> = {
  "/markets": "Markets",
  "/wallet": "Wallet",
  "/profile": "Profile",
  "/predictions": "My predictions",
  "/leaderboards": "Leaderboards"
};

function getBreadcrumbLabel(pathname: string): string {
  if (PATH_LABELS[pathname]) return PATH_LABELS[pathname];
  if (pathname.startsWith("/markets/")) return "Market";
  return "Markets";
}

export interface DashboardTopBarProps {
  /** Override breadcrumb (e.g. for admin). */
  breadcrumbLabel?: string;
  displayName: string | null;
  isAdmin: boolean;
  profilePictureUrl?: string | null;
  /** Show view tabs (Spreadsheet, Timeline, etc.). */
  showViewTabs?: boolean;
}

export function DashboardTopBar({
  breadcrumbLabel: breadcrumbOverride,
  displayName,
  isAdmin,
  profilePictureUrl,
  showViewTabs = false
}: DashboardTopBarProps) {
  const pathname = usePathname();
  const breadcrumbLabel = breadcrumbOverride ?? getBreadcrumbLabel(pathname);
  return (
    <div className="dashboard-topbar border-b border-gray-200 bg-white/95 dark:border-gray-700 dark:bg-gray-900/95">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <nav className="text-sm text-gray-600 dark:text-gray-400" aria-label="Breadcrumb">
            <Link
              href="/markets"
              className="hover:text-primary hover:underline dark:hover:text-primary"
            >
              Markets
            </Link>
            <span className="mx-1">›</span>
            <span className="font-medium text-gray-900 dark:text-gray-100">
              {breadcrumbLabel}
            </span>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden max-w-[220px] sm:block">
            <HeaderSearch />
          </div>
          <button
            type="button"
            className="dashboard-topbar-btn hidden rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 sm:block"
          >
            Filter
          </button>
          <button
            type="button"
            className="dashboard-topbar-btn hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 sm:block"
            aria-label="More options"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1  0 010 2z" />
            </svg>
          </button>
          <Link
            href="/wallet"
            className="dashboard-topbar-btn relative flex rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
            aria-label="Notifications"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              1
            </span>
          </Link>
          <button
            type="button"
            className="dashboard-topbar-btn flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            Share
          </button>
          <UserMenu
            displayName={displayName}
            isAdmin={isAdmin}
            profilePictureUrl={profilePictureUrl}
          />
        </div>
      </div>
      {showViewTabs && <ViewTabs showTabs />}
    </div>
  );
}
