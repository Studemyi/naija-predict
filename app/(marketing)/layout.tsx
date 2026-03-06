import type { ReactNode } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Footer } from "@/components/Footer";
import { getSiteSettings } from "@/lib/siteSettings";

export default async function MarketingLayout({
  children
}: {
  children: ReactNode;
}) {
  const settings = await getSiteSettings();
  return (
    <div className="flex min-h-screen flex-col bg-secondary text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <AppHeader />
      <main className="flex-1">{children}</main>
      <Footer siteName={settings.siteName} footerTagline={settings.footerTagline} />
    </div>
  );
}

