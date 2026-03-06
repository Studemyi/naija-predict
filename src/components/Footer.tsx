import Link from "next/link";
import { Logo } from "@/components/Logo";

type FooterProps = {
  siteName?: string;
  footerTagline?: string;
};

export function Footer({ siteName, footerTagline }: FooterProps) {
  const year = new Date().getFullYear();
  const tagline =
    footerTagline?.trim() ||
    "Nigeria's prediction market for politics, economy, crypto, and culture.";
  const copyrightName = siteName?.trim() || "Vantage NG";

  return (
    <footer className="app-footer">
      <div className="app-footer-inner">
        {/* Brand + mission */}
        <div className="space-y-3 md:max-w-xs">
          <Logo
            href="/"
            className="-ml-2"
            imageClassName="h-8 w-auto"
          />
          <p className="caption">{tagline}</p>
          <p className="caption">
            Turn your insight into measurable forecasting skill and track record
            on Nigeria-first markets.
          </p>
        </div>

        {/* Product navigation */}
        <nav className="grid flex-1 gap-6 text-xs sm:grid-cols-2 md:grid-cols-3">
          <div className="footer-nav-group">
            <h2 className="footer-nav-heading">Product</h2>
            <ul className="space-y-1.5">
              <li><Link href="/markets" className="footer-nav-link">Markets</Link></li>
              <li><Link href="/wallet" className="footer-nav-link">Wallet</Link></li>
              <li><Link href="/leaderboards" className="footer-nav-link">Leaderboards</Link></li>
              <li><Link href="/profile" className="footer-nav-link">Profile</Link></li>
            </ul>
          </div>
          <div className="footer-nav-group">
            <h2 className="footer-nav-heading">Company</h2>
            <ul className="space-y-1.5">
              <li><Link href="/about" className="footer-nav-link">About</Link></li>
              <li><Link href="/how-it-works" className="footer-nav-link">How it works</Link></li>
              <li><Link href="/faq" className="footer-nav-link">FAQ</Link></li>
              <li><Link href="/contact" className="footer-nav-link">Contact us</Link></li>
            </ul>
          </div>
          <div className="footer-nav-group">
            <h2 className="footer-nav-heading">Legal</h2>
            <ul className="space-y-1.5">
              <li><Link href="/privacy-policy" className="footer-nav-link">Privacy Policy</Link></li>
              <li><Link href="/terms" className="footer-nav-link">Terms of Service</Link></li>
            </ul>
          </div>
        </nav>
      </div>

      <div className="app-footer-bottom">
        <div className="app-footer-bottom-inner">
          <p className="dark:text-gray-400">© {year} {copyrightName}. All rights reserved.</p>
          <p className="max-w-md text-[11px] dark:text-gray-500">
            Prediction markets are experimental and carry financial risk. This
            product experience and copy are not legal or investment advice.
          </p>
        </div>
      </div>
    </footer>
  );
}
