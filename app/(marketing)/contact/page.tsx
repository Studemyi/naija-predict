import { getSiteSettings } from "@/lib/siteSettings";
import { FooterCtaStrip } from "@/components/FooterCtaStrip";

export default async function ContactPage() {
  const settings = await getSiteSettings();
  return (
    <main className="bg-secondary text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-6">
        <header className="space-y-2">
          <p className="eyebrow">
            Contact
          </p>
          <h1 className="heading-page">Contact the Vantage NG team</h1>
          <p className="lead">
            This is a product UX and research MVP. If you have feedback on the
            flows, wording, or market mechanics, we&apos;d love to hear from
            you.
          </p>
        </header>

        <section className="section space-y-3">
          <p className="body">
            For now, treat this contact section as a placeholder. In a live
            deployment, this is where you would see official email addresses,
            support channels, and compliance contacts for the operating entity
            behind Vantage NG.
          </p>
          <p className="body">
            You can adapt this page later to your preferred support stack
            (shared inbox, help center, WhatsApp, or in-product chat).
          </p>
        </section>

        <section className="card rounded-lg p-4">
          <h2 className="heading-subsection">Suggested future structure</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>General product questions</li>
            <li>Account and onboarding support</li>
            <li>Reporting bugs, abuse, or suspicious activity</li>
            <li>Media, partnership, or regulatory enquiries</li>
          </ul>
        </section>

        <FooterCtaStrip allowSignups={settings.allowSignups} />
      </div>
    </main>
  );
}

