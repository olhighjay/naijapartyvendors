/** City (optional), LGA, and state for cards and profiles. */
export function formatVendorLocality(vendor: {
  city?: string | null;
  lga?: string | null;
  state: string;
}): string {
  const parts = [vendor.city?.trim(), vendor.lga?.trim(), vendor.state.trim()].filter(
    Boolean,
  ) as string[];
  return parts.join(", ");
}

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

/** Format a whole-naira amount, e.g. 15000 -> "₦15,000". */
export function formatNaira(amount: number): string {
  return nairaFormatter.format(amount);
}

/** Prefer free-text note; otherwise min–max or “From min”. */
export function formatVendorPrice(vendor: {
  priceNote?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
}): string | null {
  if (vendor.priceNote?.trim()) return vendor.priceNote.trim();
  if (vendor.minPrice != null && vendor.maxPrice != null) {
    return `${formatNaira(vendor.minPrice)} – ${formatNaira(vendor.maxPrice)}`;
  }
  if (vendor.minPrice != null) return `From ${formatNaira(vendor.minPrice)}`;
  return null;
}

/** Rating to one decimal, e.g. 4 -> "4.0". */
export function formatRating(rating: number): string {
  return (Number.isFinite(rating) ? rating : 0).toFixed(1);
}

/** Cut text to `maxLength` characters on a word boundary, adding an ellipsis. */
export function truncate(text: string, maxLength: number): string {
  const clean = text
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= maxLength) return clean;

  const slice = clean.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > maxLength * 0.6 ? slice.slice(0, lastSpace) : slice;

  return `${cut.replace(/[\s.,;:!?-]+$/, "")}…`;
}

const displayDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Africa/Lagos",
});

/** Day-month-year, e.g. "4 Nov 2026" (SDD 13). */
export function formatDisplayDate(date: Date | string): string {
  return displayDateFormatter.format(new Date(date));
}
