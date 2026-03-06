export default function TermsOfServicePage() {
  return (
    <main className="bg-secondary text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-6">
        <header className="space-y-2">
          <p className="eyebrow">
            Terms of Service
          </p>
          <h1 className="heading-page">
            Terms of Service (non-final draft)
          </h1>
          <p className="lead">
            These terms are placeholder scaffolding for a future, fully reviewed
            legal agreement governing use of any production Vantage NG product.
          </p>
        </header>

        <section className="section space-y-4">
          <div className="space-y-2">
            <h2 className="heading-subsection">1. Eligibility & account</h2>
            <p className="body">
              A final terms document would specify who may use the service,
              including age, residency, and any other eligibility requirements
              set by law or licensing conditions, as well as how accounts are
              opened, verified, and closed.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="heading-subsection">2. Use of the service</h2>
            <p className="body">
              This section would set acceptable use rules for prediction
              markets, including prohibitions on abuse, fraud, market
              manipulation, or illegal activity, and consequences for violating
              those rules.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="heading-subsection">
              3. Risk disclosure & no guarantees
            </h2>
            <p className="body">
              Any real-money forecasting or trading product must clearly explain
              that participants can lose funds, that market prices do not
              guarantee outcomes, and that nothing on the platform is financial
              or investment advice.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="heading-subsection">
              4. Limitation of liability & disclaimers
            </h2>
            <p className="body">
              In a production agreement, this would describe how liability is
              limited to the extent permitted by law and include the necessary
              disclaimers around availability, data accuracy, and third-party
              services.
            </p>
          </div>

          <p className="caption">
            Replace this entire page with jurisdiction-specific terms drafted
            and approved by qualified counsel before launching any live product
            or onboarding real users.
          </p>
        </section>
      </div>
    </main>
  );
}

