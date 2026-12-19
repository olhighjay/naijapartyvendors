/** Directory search/filter helpers. */
export type VendorSearchParams = {
  keyword?: string;
  categorySlug?: string;
  state?: string;
  city?: string;
  sort?: "newest" | "highest_rated" | "most_viewed";
  minPrice?: number;
  maxPrice?: number;
};

export type PriceRangeBounds = {
  min: number;
  max: number;
};

/** Parse a non-negative whole-naira query value. */
export function parsePriceBound(value?: string): number | undefined {
  if (!value?.trim()) return undefined;
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return undefined;
  return Math.round(amount);
}

export function clampPrice(value: number, bounds: PriceRangeBounds) {
  return Math.min(bounds.max, Math.max(bounds.min, Math.round(value)));
}

/** Use the catalog's lowest and highest vendor minimum prices as slider bounds. */
export function normalizePriceBounds(
  min: number | null | undefined,
  max: number | null | undefined,
): PriceRangeBounds {
  const rawMin = Number.isFinite(min) ? Math.max(0, Math.round(min as number)) : 0;
  const rawMax = Number.isFinite(max)
    ? Math.max(rawMin, Math.round(max as number))
    : rawMin;
  return { min: rawMin, max: rawMax };
}

/** Keep slider steps on ₦1,000 when both ends allow it; otherwise move in whole naira. */
export function priceRangeStep(bounds: PriceRangeBounds) {
  const span = bounds.max - bounds.min;
  if (span <= 0) return 1;
  if (bounds.min % 1000 === 0 && bounds.max % 1000 === 0 && span >= 1000) {
    return 1000;
  }
  return 1;
}
