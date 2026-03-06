export default function PrivacyPolicyPage() {
  return (
    <main className="bg-secondary text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-6">
        <header className="space-y-2">
          <p className="eyebrow">
            Privacy Policy
          </p>
          <h1 className="heading-page">Privacy Policy (MVP draft)</h1>
          <p className="lead">
            This is placeholder text for a future, jurisdiction-specific privacy
            policy. Do not treat this as a final or legally vetted document.
          </p>
        </header>

        <section className="section space-y-4">
          <p className="body">
            Any real deployment of Vantage NG must be backed by a proper
            privacy policy drafted with qualified legal counsel, tailored to the
            operating entity, regulators, and data protection rules that apply
            (such as NDPR and any other relevant frameworks).
          </p>

          <div className="space-y-2">
            <h2 className="heading-subsection">1. Information we may collect</h2>
            <p className="body">
              In a production environment, this section would describe what
              personal information is collected (such as name, contact details,
              device information, usage logs, and financial transaction
              metadata), and for what purposes.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="heading-subsection">
              2. How information may be used
            </h2>
            <p className="body">
              Here you would explain how data is used to operate the product,
              comply with law, prevent fraud, and improve user experience, with
              clear references to legal bases for processing.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="heading-subsection">3. Your rights and choices</h2>
            <p className="body">
              A complete policy would spell out users&apos; rights to access,
              correct, delete, or export their data, as well as how to contact
              the data controller or lodge complaints with regulators.
            </p>
          </div>

          <p className="caption">
            Until this text is replaced by formal, reviewed legal language, it
            should be treated purely as a design placeholder and not relied on
            for compliance or contractual purposes.
          </p>
        </section>
      </div>
    </main>
  );
}

