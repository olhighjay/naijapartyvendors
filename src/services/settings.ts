import { prisma } from "@/services/db";
import {
  DEFAULT_SETTINGS,
  SETTING_KEYS,
  isSettingKey,
  mergeSettings,
  type SettingKey,
  type SiteSettings,
} from "@/utils/settings";

export { DEFAULT_SETTINGS, SETTING_KEYS };
export type { SettingKey, SiteSettings };

/** All settings, with defaults filled in for missing rows. */
export async function getSettings(): Promise<SiteSettings> {
  try {
    const rows = await prisma.siteSetting.findMany();
    return mergeSettings(rows);
  } catch (err) {
    // Build/prerender or a down database should still render with defaults.
    console.error("getSettings failed; using defaults.", err);
    return { ...DEFAULT_SETTINGS };
  }
}

/** Upsert only the provided, known keys. Returns the full settings. */
export async function updateSettings(
  partial: Partial<SiteSettings>,
): Promise<SiteSettings> {
  const entries = Object.entries(partial).filter(
    (entry): entry is [SettingKey, string] =>
      isSettingKey(entry[0]) && typeof entry[1] === "string",
  );

  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.siteSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      }),
    ),
  );

  return getSettings();
}
