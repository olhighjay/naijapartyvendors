/**
 * Helpers for vendor public share links and Open Graph / Twitter previews.
 */
import { absoluteUrl, publicVendorUrl } from "@/utils/app-url";
import { stripHtml } from "@/utils/html";

export function vendorShareCoverPath(vendor: {
  images: { storagePath: string }[];
  logoPath?: string | null;
}): string | null {
  return vendor.images[0]?.storagePath ?? vendor.logoPath ?? null;
}

/** Plain preview text: description + optional email. */
export function vendorShareDescription(vendor: {
  description: string;
  email?: string | null;
}): string {
  const plain = stripHtml(vendor.description).slice(0, 240);
  const email = vendor.email?.trim();
  if (plain && email) return `${plain} · ${email}`;
  if (plain) return plain;
  if (email) return email;
  return "Vendor listing on Naija Party Vendors.";
}

/** Message body for WhatsApp / Telegram / Email (without the URL). */
export function vendorShareMessage(vendor: {
  businessName: string;
  description: string;
  email?: string | null;
}): string {
  const description = vendorShareDescription(vendor);
  return [
    `Check out ${vendor.businessName} on Naija Party Vendors`,
    description,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function vendorSharePayload(vendor: {
  slug: string;
  businessName: string;
  description: string;
  email?: string | null;
  images: { storagePath: string }[];
  logoPath?: string | null;
}) {
  const url = publicVendorUrl(vendor.slug);
  const description = vendorShareDescription(vendor);
  const message = vendorShareMessage(vendor);
  const coverPath = vendorShareCoverPath(vendor);
  const imageUrl = coverPath ? absoluteUrl(coverPath) : null;
  return {
    url,
    title: vendor.businessName,
    description,
    /** Full share copy used by messaging apps (title + description). */
    message,
    imageUrl,
  };
}
