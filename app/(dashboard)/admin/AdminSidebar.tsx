"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/admin", label: "Dashboard", icon: "grid" },
  { href: "/admin/predictions", label: "Predictions", icon: "target" },
  { href: "/admin/markets", label: "Markets", icon: "list" },
  { href: "/admin/users", label: "Users", icon: "user" },
  { href: "/admin/financials", label: "Financials", icon: "wallet" },
  { href: "/admin/settings", label: "Site settings", icon: "cog" },
  { href: "/admin/appearance", label: "Appearance", icon: "paint" },
  { href: "/admin/behaviour", label: "Behaviour", icon: "behaviour" },
  { href: "/admin/comments", label: "Comments", icon: "comment" }
];

function NavIcon({ icon }: { icon: string }) {
  const path =
    icon === "list"
      ? "M4 6h16M4 10h16M4 14h16M4 18h16"
      : icon === "user"
        ? "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
        : icon === "wallet"
          ? "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
          : icon === "comment"
            ? "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            : "M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6z M4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2z M14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6z M14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z";
  return (
    <svg
      className="h-5 w-5 shrink-0"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

function NavLinks({ onLinkClick }: { onLinkClick?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex flex-col gap-1">
      {LINKS.map(({ href, label, icon }) => {
        const isActive =
          pathname === href ||
          (href !== "/admin" && pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            onClick={onLinkClick}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium no-underline transition-colors hover:no-underline ${
              isActive
                ? "bg-primary text-white dark:bg-primary dark:text-white"
                : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
            }`}
          >
            <NavIcon icon={icon} />
            {label}
          </Link>
        );
      })}
    </div>
  );
}

const legendText = (userDisplayName: string | null) =>
  userDisplayName?.trim()
    ? `${userDisplayName.trim()} Admin`
    : "Admin Dashboard";

export function AdminSidebar({
  userDisplayName = null
}: {
  userDisplayName?: string | null;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const title = legendText(userDisplayName ?? null);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700 lg:border-0 lg:px-0 lg:pb-4">
        <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
          Admin
        </span>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden"
          aria-label="Close menu"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="px-4 lg:px-0">
        <div className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700">
          <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
            {title}
          </span>
        </div>
      </div>
      <nav className="mt-4 flex-1 overflow-y-auto px-4 lg:px-0">
        <NavLinks onLinkClick={() => setMobileOpen(false)} />
      </nav>
      <div className="mt-4 border-t border-gray-200 px-4 py-4 dark:border-gray-700 lg:px-0">
        <Link
          href="/markets"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back to app
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed left-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 lg:hidden"
        aria-label="Open admin menu"
      >
        <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}
      <aside
        className={`fixed left-0 top-0 z-50 h-full w-[260px] border-r border-gray-200 bg-white transition-transform duration-200 dark:border-gray-700 dark:bg-gray-900 lg:static lg:z-auto lg:block lg:w-[260px] lg:shrink-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex h-full flex-col overflow-y-auto px-4 py-4 lg:px-4">
          {sidebarContent}
        </div>
      </aside>
    </>
  );
}
