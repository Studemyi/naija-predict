import { getSiteSettings } from "@/lib/siteSettings";
import { FooterCtaStrip } from "@/components/FooterCtaStrip";

const faqs = [
  {
    question: "Is Vantage NG live for real-money trading?",
    answer:
      "Today, this experience is an MVP for testing Nigeria-first prediction market UX. It is not a licensed, production betting platform, and nothing here should be treated as an offer to the public or financial advice."
  },
  {
    question: "What can I predict on?",
    answer:
      "The product is designed around high-signal Nigerian events: elections, policy changes, FX, football, and culture. Markets are framed as clear YES/NO questions with transparent resolution criteria."
  },
  {
    question: "Is this the same as sports betting?",
    answer:
      "The UX borrows familiar elements from popular Nigerian betting and content apps, but the goal is to help people express and measure beliefs about real-world outcomes, not just place random slips."
  },
  {
    question: "Is this legal or investment advice?",
    answer:
      "No. All content, examples, and copy in this MVP are for product exploration only and do not constitute legal, tax, or investment advice. Any deployment would require proper regulatory, legal, and compliance review."
  }
];

export default async function FAQPage() {
  const settings = await getSiteSettings();
  return (
    <main className="bg-secondary text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-6">
        <header className="space-y-2">
          <p className="eyebrow">
            FAQ
          </p>
          <h1 className="heading-page">Frequently asked questions</h1>
          <p className="lead">
            Quick answers to how this Nigeria-first prediction market product
            experience is intended to work.
          </p>
        </header>

        <dl className="section space-y-4">
          {faqs.map((item) => (
            <div
              key={item.question}
              className="card rounded-lg p-4"
            >
              <dt className="text-sm font-semibold">{item.question}</dt>
              <dd className="body mt-2">
                {item.answer}
              </dd>
            </div>
          ))}
        </dl>

        <FooterCtaStrip allowSignups={settings.allowSignups} />
      </div>
    </main>
  );
}

