"use server";

import { revalidatePath } from "next/cache";
import { requirePermissionAction } from "@/lib/auth";
import { adminAuditActor, logAudit } from "@/services/audit";
import {
  success,
  toFailure,
  toRawObject,
  validationFailure,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";
import { settingsSchema } from "@/utils/validation";
import { updateSettings, type SiteSettings } from "@/services/settings";

/** Super Admin only. Only the keys supplied are changed. */
export async function updateSettingsAction(
  input: FormData | Record<string, unknown>,
): Promise<ActionResult<SiteSettings>> {
  const admin = await requirePermissionAction("settings.manage");
  try {
    const parsed = settingsSchema.safeParse(toRawObject(input));
    if (!parsed.success) return validationFailure(parsed.error);

    const updated = await updateSettings(parsed.data);
    revalidatePath("/", "layout");
    await logAudit({
      action: AuditActions.SETTINGS_UPDATE,
      ...adminAuditActor(admin),
      entityType: "SiteSetting",
      whatChanged: "Updated site settings",
      metadata: { keys: Object.keys(parsed.data) },
    });
    return success(updated);
  } catch (err) {
    return toFailure(err);
  }
}
