import type { ReactNode } from "react";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardTopBar } from "./DashboardTopBar";
import type { DashboardSidebarProps } from "./DashboardSidebar";
import type { DashboardTopBarProps } from "./DashboardTopBar";

export interface DashboardLayoutProps {
  children: ReactNode;
  sidebarProps: DashboardSidebarProps;
  topBarProps?: Partial<DashboardTopBarProps>;
  /** Show view tabs in top bar (e.g. on predictions page). */
  showViewTabs?: boolean;
  /** Optional footer (e.g. site Footer component). */
  footer?: ReactNode;
}

export function DashboardLayout({
  children,
  sidebarProps,
  topBarProps = {},
  showViewTabs = false,
  footer
}: DashboardLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8F9FB] text-gray-900 transition-colors dark:bg-gray-950 dark:text-gray-100">
      <div className="flex min-h-0 flex-1 flex-row">
        <DashboardSidebar {...sidebarProps} />
        <div className="dashboard-main-content flex min-w-0 flex-1 flex-col">
          <DashboardTopBar
            displayName={sidebarProps.displayName}
            isAdmin={sidebarProps.isAdmin}
            profilePictureUrl={sidebarProps.profilePictureUrl}
            showViewTabs={showViewTabs}
            {...topBarProps}
          />
          <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-6">
            {children}
          </div>
        </div>
      </div>
      {footer}
    </div>
  );
}
