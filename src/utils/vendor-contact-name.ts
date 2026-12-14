/**
 * Derive a short “Contact Name” for the admin table.
 *
 * Preference order:
 * 1. Local part of the email (before @), with dots/underscores turned into spaces
 * 2. First word of the business name
 * 3. Em dash if nothing else works
 *
 * Example: `tester@test.com` → `Tester`
 *
 * @param vendor - Needs at least email + businessName
 */
import type { VendorRow } from "@/types/vendor-row";

export function vendorContactName(vendor: VendorRow) {
  if (vendor.email?.trim()) {
    const localPart = vendor.email.split("@")[0] ?? "";
    if (localPart) {
      return localPart
        .replace(/[._-]+/g, " ") // jane.doe_smith → jane doe smith
        .replace(/\b\w/g, (character) => character.toUpperCase()); // title case
    }
  }
  return vendor.businessName.split(/\s+/)[0] || "—";
}
