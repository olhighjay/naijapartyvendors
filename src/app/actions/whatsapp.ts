"use server";

import { redirect } from "next/navigation";
import { logAudit } from "@/services/audit";
import { failure, success, toFailure, type ActionResult } from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";
import { buildWhatsAppUrl } from "@/utils/whatsapp";
import { recordWhatsappClick } from "@/services/activity";
import { getSettings } from "@/services/settings";

async function track(vendorId: string) {
  const vendor = await recordWhatsappClick(vendorId);
  if (!vendor) return null;
  const settings = await getSettings();
  await logAudit({
    action: AuditActions.VENDOR_WHATSAPP_CLICK,
    actorType: "PUBLIC",
    entityType: "Vendor",
    entityId: vendor.id,
    whatChanged: `WhatsApp click for “${vendor.businessName}”`,
    metadata: { slug: vendor.slug },
  });
  return {
    slug: vendor.slug,
    url: buildWhatsAppUrl(
      vendor.whatsappNumber,
      settings.whatsappMessageTemplate,
      vendor.businessName,
    ),
  };
}

/**
 * Count the click, then return the wa.me link (SDD 7.6). The client sends the
 * GA4 event and then does `window.open(url)`.
 */
export async function trackWhatsappClick(
  vendorId: string,
): Promise<ActionResult<{ url: string }>> {
  try {
    const result = await track(vendorId);
    if (!result) return failure("This vendor is not available.");
    return success({ url: result.url });
  } catch (err) {
    return toFailure(err);
  }
}

/** Same, but navigates straight to WhatsApp (use as a form action). */
export async function openWhatsapp(vendorId: string): Promise<void> {
  const result = await track(vendorId);
  if (!result) redirect("/vendors");
  redirect(result.url);
}
