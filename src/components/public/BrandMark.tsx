import Link from "next/link";

export const SITE_LOGO_SRC = "/images/logo.png";

type BrandMarkProps = {
  siteName: string;
  /** Dark footer / CTA surfaces */
  tone?: "default" | "onDark";
  href?: string;
  /** Hide the wordmark and show only the logo image. */
  markOnly?: boolean;
  /** Logo box size classes (default matches prior compact mark). */
  logoClassName?: string;
  className?: string;
};

export function BrandMark({
  siteName,
  tone = "default",
  href = "/",
  markOnly = false,
  logoClassName = "h-9 w-9 sm:h-10 sm:w-10",
  className = "",
}: BrandMarkProps) {
  const onDark = tone === "onDark";

  return (
    <Link
      href={href}
      className={`inline-flex min-w-0 items-center gap-2 sm:gap-3 ${className}`.trim()}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SITE_LOGO_SRC}
        alt={siteName}
        width={64}
        height={64}
        className={`shrink-0 object-contain ${logoClassName}`.trim()}
      />
      {markOnly ? null : (
        <span className="flex min-w-0 flex-col leading-tight">
          <span
            className={`truncate text-xs font-semibold tracking-[0.04em] sm:text-base ${
              onDark ? "text-white" : "text-primary"
            }`}
          >
            {siteName.toUpperCase()}
          </span>
          <span
            className={`hidden truncate text-[10px] uppercase tracking-[0.18em] sm:block ${
              onDark ? "text-white/70" : "text-muted"
            }`}
          >
            Your party. Your people.
          </span>
        </span>
      )}
    </Link>
  );
}
