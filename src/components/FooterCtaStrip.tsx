import Link from "next/link";

type FooterCtaStripProps = {
  allowSignups?: boolean;
};

export function FooterCtaStrip({ allowSignups = true }: FooterCtaStripProps) {
  return (
    <section className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-white via-emerald-50 to-lime-50 px-5 py-6 shadow-cta dark:border-emerald-600/40 dark:from-gray-900 dark:via-emerald-950/50 dark:to-gray-900 dark:text-gray-200 md:px-6 md:py-8">
      <div className="flex flex-col items-center gap-4 text-center md:flex-row md:justify-between md:text-left">
        <p className="lead m-0 max-w-xl">
          Ready to predict? {allowSignups ? "Get started free in under 60 seconds." : "Explore live markets now."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
          {allowSignups ? (
            <Link href="/signup" className="btn-cta-primary shadow-primary-glow no-underline hover:no-underline">
              Get started free
            </Link>
          ) : null}
          <Link href="/markets" className="btn-cta-secondary no-underline hover:no-underline">
            View markets →
          </Link>
        </div>
      </div>
    </section>
  );
}
