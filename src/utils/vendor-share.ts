/**
 * Helpers for vendor public share links, Open Graph previews, and SEO copy.
 */
import { absoluteUrl, publicVendorUrl } from "@/utils/app-url";
import { stripHtml } from "@/utils/html";

export type VendorShareSource = {
  slug: string;
  businessName: string;
  description: string;
  email?: string | null;
  city?: string | null;
  state?: string | null;
  ratingAverage?: number | null;
  ratingCount?: number | null;
  category?: { name: string } | null;
  images: { storagePath: string; altText?: string | null }[];
  logoPath?: string | null;
};

export function vendorShareCoverPath(vendor: {
  images: { storagePath: string }[];
  logoPath?: string | null;
}): string | null {
  return vendor.images[0]?.storagePath ?? vendor.logoPath ?? null;
}

export function vendorLocationLabel(vendor: {
  city?: string | null;
  state?: string | null;
}): string {
  return [vendor.city?.trim(), vendor.state?.trim()].filter(Boolean).join(", ");
}

/** Public SEO / preview description — no private contact fields. */
export function vendorShareDescription(vendor: {
  description: string;
  category?: { name: string } | null;
  city?: string | null;
  state?: string | null;
  ratingAverage?: number | null;
  ratingCount?: number | null;
  businessName?: string;
}): string {
  const plain = stripHtml(vendor.description).replace(/\s+/g, " ").trim();
  const location = vendorLocationLabel(vendor);
  const category = vendor.category?.name?.trim();
  const ratingCount = vendor.ratingCount ?? 0;
  const ratingAverage = vendor.ratingAverage ?? 0;

  const bits: string[] = [];
  if (category && location) {
    bits.push(`${category} in ${location}`);
  } else if (category) {
    bits.push(category);
  } else if (location) {
    bits.push(location);
  }
  if (ratingCount > 0) {
    bits.push(`${ratingAverage.toFixed(1)}★ from ${ratingCount} review${ratingCount === 1 ? "" : "s"}`);
  }

  const lead = bits.join(" · ");
  const body = plain.slice(0, 160);
  if (lead && body) return `${lead}. ${body}`.slice(0, 300);
  if (body) return body;
  if (lead) return `${lead} on Naija Party Vendors.`;
  return vendor.businessName
    ? `${vendor.businessName} on Naija Party Vendors.`
    : "Vendor listing on Naija Party Vendors.";
}

export function vendorSeoTitle(vendor: {
  businessName: string;
  category?: { name: string } | null;
  city?: string | null;
  state?: string | null;
}): string {
  const location = vendorLocationLabel(vendor);
  const category = vendor.category?.name?.trim();
  if (category && location) {
    return `${vendor.businessName} — ${category} in ${location}`;
  }
  if (location) return `${vendor.businessName} — ${location}`;
  if (category) return `${vendor.businessName} — ${category}`;
  return vendor.businessName;
}

/** Message body for WhatsApp / Telegram / Email (without the URL). */
export function vendorShareMessage(vendor: VendorShareSource): string {
  const description = vendorShareDescription(vendor);
  return [`Check out ${vendor.businessName} on Naija Party Vendors`, description]
    .filter(Boolean)
    .join("\n\n");
}

export function vendorOgImageUrl(slug: string): string {
  return absoluteUrl(`/vendors/${encodeURIComponent(slug)}/opengraph-image`);
}

export function vendorSharePayload(vendor: VendorShareSource) {
  const url = publicVendorUrl(vendor.slug);
  const description = vendorShareDescription(vendor);
  const message = vendorShareMessage(vendor);
  const coverPath = vendorShareCoverPath(vendor);
  const imageUrl = vendorOgImageUrl(vendor.slug);
  return {
    url,
    title: vendorSeoTitle(vendor),
    description,
    /** Full share copy used by messaging apps (title + description). */
    message,
    /** Cover source path (banner or logo) — used when generating the OG card. */
    coverPath,
    /** Stable crawler-facing preview image URL. */
    imageUrl,
  };
}
