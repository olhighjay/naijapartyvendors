/** Site setting keys and defaults (SDD 7.9). Defaults match prisma/seed.ts. */
export const SETTING_KEYS = [
  "siteName",
  "heroTitle",
  "heroSupportingSentence",
  "aboutText",
  "contactEmail",
  "contactPhone",
  "whatsappMessageTemplate",
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

export type SiteSettings = Record<SettingKey, string>;

export const DEFAULT_WHATSAPP_TEMPLATE =
  "Hello {business name}, I found you on Naija Party Vendors and I would like to enquire about your services.";

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "Naija Party Vendors",
  heroTitle: "Find the right vendors for your next celebration",
  heroSupportingSentence:
    "Browse trusted event vendors across Nigeria, compare photos and ratings, then continue on WhatsApp.",
  aboutText:
    "Naija Party Vendors is a public directory of businesses that serve events and parties in Nigeria. Visitors browse approved listings and enquire on WhatsApp. Vendors submit a listing for review; administrators publish and maintain every public profile.",
  contactEmail: "",
  contactPhone: "",
  whatsappMessageTemplate: DEFAULT_WHATSAPP_TEMPLATE,
};

export function isSettingKey(key: string): key is SettingKey {
  return (SETTING_KEYS as readonly string[]).includes(key);
}

/** Merge stored key/value rows over the defaults. Unknown keys are ignored. */
export function mergeSettings(
  rows: ReadonlyArray<{ key: string; value: string }>,
): SiteSettings {
  const merged: SiteSettings = { ...DEFAULT_SETTINGS };

  for (const row of rows) {
    if (isSettingKey(row.key)) {
      merged[row.key] = row.value;
    }
  }

  return merged;
}
