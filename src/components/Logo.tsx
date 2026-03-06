import Link from "next/link";
import Image from "next/image";

type LogoProps = {
  href?: string;
  className?: string;
  imageClassName?: string;
  /** When set, overrides theme-based switching (e.g. in header/footer). Omit to follow dark mode. */
  variant?: "light" | "dark";
  /** From site settings; when set, used instead of default static logos (e.g. for custom branding). */
  logoLightUrl?: string | null;
  logoDarkUrl?: string | null;
};

const DEFAULT_LIGHT = "/logo-white-background.webp";
const DEFAULT_DARK = "/logo-dark-background.webp";

export function Logo({
  href = "/",
  className = "",
  imageClassName = "",
  variant,
  logoLightUrl,
  logoDarkUrl
}: LogoProps) {
  const baseClasses = `object-contain ${imageClassName}`.trim();
  const alt = "Vantage NG – Predict. Profit. Prevail.";
  const lightSrc = logoLightUrl?.trim() || DEFAULT_LIGHT;
  const darkSrc = logoDarkUrl?.trim() || DEFAULT_DARK;
  const lightIsExternal = lightSrc.startsWith("http");
  const darkIsExternal = darkSrc.startsWith("http");

  return (
    <Link href={href} className={`flex items-center ${className}`}>
      <div className="relative h-10 w-[170px] sm:h-12 sm:w-[210px]">
        {/* Light logo: visible by default, hidden in dark mode */}
        {lightIsExternal ? (
          <img
            src={lightSrc}
            alt={variant === "dark" ? "" : alt}
            className={`h-full w-full ${variant === "dark" ? "hidden" : `${baseClasses} dark:hidden`}`}
          />
        ) : (
          <Image
            src={lightSrc}
            alt={variant === "dark" ? "" : alt}
            fill
            priority
            className={variant === "dark" ? "hidden" : `${baseClasses} dark:hidden`}
          />
        )}
        {/* Dark logo: hidden by default, visible in dark mode */}
        {darkIsExternal ? (
          <img
            src={darkSrc}
            alt={variant === "light" ? "" : alt}
            className={`h-full w-full ${variant === "light" ? "hidden" : variant === "dark" ? baseClasses : `${baseClasses} hidden dark:block`}`}
          />
        ) : (
          <Image
            src={darkSrc}
            alt={variant === "light" ? "" : alt}
            fill
            priority={false}
            className={variant === "light" ? "hidden" : variant === "dark" ? baseClasses : `${baseClasses} hidden dark:block`}
          />
        )}
      </div>
    </Link>
  );
}

