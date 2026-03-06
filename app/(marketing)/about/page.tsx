import { getSiteSettings } from "@/lib/siteSettings";
import { FooterCtaStrip } from "@/components/FooterCtaStrip";

export default async function AboutPage() {
  const settings = await getSiteSettings();
  return (
    <main className="bg-secondary text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-6">
        <header className="space-y-2">
          <p className="eyebrow">
            About
          </p>
          <h1 className="heading-page">
            Built for Nigerian forecasters, not foreign casinos
          </h1>
          <p className="lead">
            Vantage NG is a Nigeria-first prediction market product experience
            designed around how Nigerians actually talk, bet, and debate the
            future — from elections and FX to football and pop culture.
          </p>
        </header>

        <section className="section space-y-3">
          <p className="body">
            Instead of buried odds tables and confusing FX conversions, Vantage NG
            makes markets feel like the feeds and products Nigerians already
            know: YouTube-style tiles, Sportybet-inspired slips, and
            WhatsApp-native language.
          </p>
          <p className="body">
            This is an MVP product experience and not a live licensed betting
            platform. The current copy, flows, and mechanics are for product
            testing and design iteration only and do not constitute an offer to
            the public or financial advice.
          </p>
        </section>

        <FooterCtaStrip allowSignups={settings.allowSignups} />
      </div>
    </main>
  );
}

