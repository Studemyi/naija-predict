"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { AdminSiteSettingsForm } from "@/lib/siteSettings";
import { SettingsGeneral } from "./forms/SettingsGeneral";
import { SettingsMarketing } from "./forms/SettingsMarketing";
import { SettingsAccess } from "./forms/SettingsAccess";
import { SettingsTrending } from "./forms/SettingsTrending";
import { SettingsNews } from "./forms/SettingsNews";

const TABS = [
  { id: "general", label: "General" },
  { id: "marketing", label: "Marketing" },
  { id: "access", label: "Access" },
  { id: "trending", label: "Trending" },
  { id: "news", label: "News" }
] as const;

type TabId = (typeof TABS)[number]["id"];

interface SettingsTabsProps {
  settings: AdminSiteSettingsForm;
}

export function SettingsTabs({ settings }: SettingsTabsProps) {
  const searchParams = useSearchParams();
  const tab = (searchParams.get("tab") as TabId) || "general";
  const activeTab = TABS.some((t) => t.id === tab) ? tab : "general";

  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-1 border-b border-gray-200 dark:border-gray-700" aria-label="Site settings sections">
        {TABS.map(({ id, label }) => (
          <Link
            key={id}
            href={`/admin/settings?tab=${id}`}
            className={`rounded-t-lg px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === id
                ? "border-b-2 border-primary text-primary"
                : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <div>
        {activeTab === "general" && (
          <SettingsGeneral
            initialSiteName={settings.siteName}
            initialFooterTagline={settings.footerTagline}
            initialMetaDescription={settings.metaDescription}
          />
        )}
        {activeTab === "marketing" && (
          <SettingsMarketing
            initialHeroHeadline={settings.heroHeadline}
            initialHeroSubheadline={settings.heroSubheadline}
          />
        )}
        {activeTab === "access" && (
          <SettingsAccess
            initialAllowSignups={settings.allowSignups}
            initialMaintenanceMode={settings.maintenanceMode}
          />
        )}
        {activeTab === "trending" && <SettingsTrending initial={settings.trendingMarkets} />}
        {activeTab === "news" && <SettingsNews initial={settings.newsIntegration} />}
      </div>
    </div>
  );
}
