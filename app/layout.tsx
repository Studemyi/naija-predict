import "./globals.css";
import type { ReactNode } from "react";
import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/siteSettings";

const THEME_SCRIPT = (
  `(function(){var k='vantage-theme';var s=typeof localStorage!=='undefined'&&localStorage.getItem(k);` +
  `if(s==='dark'){document.documentElement.classList.add('dark');}` +
  `else{document.documentElement.classList.remove('dark');}})();`
);

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteName = settings.siteName ?? "Vantage NG";
  const title = `${siteName} – Nigeria Prediction Markets`;
  const description = settings.metaDescription ?? "Trade real-time predictions on Nigeria's most decisive moments — politics, economy, crypto, and culture.";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  return {
    title,
    description,
    icons: {
      icon: "/favicon.webp"
    },
    openGraph: {
      title,
      description,
      type: "website",
      ...(siteUrl && { url: siteUrl })
    },
    twitter: {
      card: "summary_large_image",
      title,
      description
    }
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const settings = await getSiteSettings();
  const primaryCss =
    settings.primaryColor != null && settings.primaryColor !== ""
      ? `:root { --color-primary: ${settings.primaryColor}; }`
      : "";

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
          suppressHydrationWarning
        />
      </head>
      <body className="bg-secondary text-gray-900 transition-colors duration-200 dark:bg-gray-950 dark:text-gray-100">
        {primaryCss ? (
          <style dangerouslySetInnerHTML={{ __html: primaryCss }} />
        ) : null}
        {children}
      </body>
    </html>
  );
}
