import { getSiteSettings } from "@/lib/siteSettings";
import { FooterCtaStrip } from "@/components/FooterCtaStrip";

export default async function HowItWorksPage() {
  const settings = await getSiteSettings();
  return (
    <main className="bg-secondary text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-6">
        <header className="space-y-2">
          <p className="eyebrow">
            How it works
          </p>
          <h1 className="heading-page">
            From question to settlement in a few clear steps
          </h1>
          <p className="lead">
            Vantage NG is designed to feel like using your favorite Nigerian
            consumer apps, while helping you build a public track record of
            being right about the future.
          </p>
        </header>

        <ol className="section space-y-4">
          <li>
            <section>
              <h2 className="heading-section text-primary">
                1. Explore live markets
              </h2>
              <p className="body">
              Browse questions on Nigerian politics, policy, FX, sports, and
              culture laid out in cards inspired by YouTube and Sportybet.
              Each market shows the current community leaning, odds, and
              closing time.
              </p>
            </section>
          </li>
          <li>
            <section>
              <h2 className="heading-section text-primary">
                2. Take a simple YES/NO position
              </h2>
              <p className="body">
              Instead of complex betting slips, you choose YES or NO on a clear
              statement. Prices move as other forecasters join and update their
              views.
              </p>
            </section>
          </li>
          <li>
            <section>
              <h2 className="heading-section text-primary">
                3. Track outcomes and your record
              </h2>
              <p className="body">
              When an event resolves from official sources, markets settle and
              your performance updates on leaderboards and profile stats, so you
              can see how often you were right before the crowd.
              </p>
            </section>
          </li>
        </ol>

        <p className="caption">
          This is a product design and UX prototype, not an active regulated
          exchange. Any copy or flows here are for demonstration and testing
          purposes only.
        </p>

        <FooterCtaStrip allowSignups={settings.allowSignups} />
      </div>
    </main>
  );
}

