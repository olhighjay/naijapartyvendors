import type { VendorsViewMode } from "@/types/vendors-view";

/**
 * Parse `?view=` from the URL into a safe view mode.
 * Anything other than `grid` falls back to list (table).
 */
export function parseVendorsViewMode(value?: string | null): VendorsViewMode {
  return value === "grid" ? "grid" : "list";
}
