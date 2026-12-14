/**
 * Small circular/rounded logo (or initial fallback) used in the vendors table and grid.
 */
export function VendorLogoAvatar({
  logoPath,
  businessName,
  size = "sm",
  className = "",
}: {
  logoPath: string | null;
  businessName: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass =
    size === "lg" ? "h-14 w-14 text-lg" : size === "md" ? "h-11 w-11 text-base" : "h-8 w-8 text-xs";
  const initial = businessName.trim().charAt(0).toUpperCase() || "V";
  const shape = className.includes("rounded-full") ? "rounded-full" : "rounded-lg";

  if (logoPath) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoPath}
        alt=""
        className={`${sizeClass} shrink-0 ${shape} object-cover ring-1 ring-border ${className}`.trim()}
      />
    );
  }

  return (
    <span
      className={`inline-flex ${sizeClass} shrink-0 items-center justify-center ${shape} bg-[#f3f0e8] font-semibold text-primary ring-1 ring-border ${className}`.trim()}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
