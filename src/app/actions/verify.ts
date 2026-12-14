"use server";

import { revalidatePath } from "next/cache";
import { logAudit } from "@/services/audit";
import {
  failure,
  success,
  toFailure,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";
import { rateLimit } from "@/utils/rate-limit";
import { getClientIp } from "@/utils/request";
import { resendVerificationFromToken } from "@/services/verification";

export type ResendVerifyData = {
  channel?: "EMAIL" | "WHATSAPP";
  alreadyVerified?: boolean;
  bothVerified?: boolean;
  businessName?: string;
};

export async function resendVerification(
  _prev: unknown,
  formData: FormData,
): Promise<ActionResult<ResendVerifyData>> {
  try {
    const token = String(formData.get("token") ?? "").trim();
    if (!token) return failure("This verification link is not valid.");

    const ip = await getClientIp();
    const limit = rateLimit(`verify-resend:${ip}`, 8, 60 * 60 * 1000);
    if (!limit.ok) {
      return failure("Too many requests. Please try again later.");
    }

    const result = await resendVerificationFromToken(token);
    revalidatePath("/verify/[token]", "page");

    await logAudit({
      action: AuditActions.VENDOR_RESEND_VERIFICATION,
      actorType: "PUBLIC",
      actorLabel: result.businessName,
      entityType: "Vendor",
      whatChanged: result.alreadyVerified
        ? `Resend skipped — already verified (${result.channel})`
        : `Resent ${result.channel} verification`,
      metadata: {
        channel: result.channel,
        alreadyVerified: result.alreadyVerified,
        bothVerified: result.bothVerified,
      },
      ip,
    });

    if (result.alreadyVerified) {
      return success({
        channel: result.channel,
        alreadyVerified: true,
        bothVerified: result.bothVerified,
        businessName: result.businessName,
      });
    }

    return success({
      channel: result.channel,
      businessName: result.businessName,
    });
  } catch (err) {
    return toFailure(err);
  }
}
