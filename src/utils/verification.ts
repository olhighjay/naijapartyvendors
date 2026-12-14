/**
 * Small shared helpers for email / WhatsApp verification (no DB access).
 * Heavier logic lives in `@/services/verification`.
 */

/** Which channel a verification token belongs to */
export type VerificationChannel = "EMAIL" | "WHATSAPP";

/**
 * How long a verification link stays valid: 24 hours.
 * Stored as milliseconds for easy Date math.
 */
export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * True when both email and WhatsApp timestamps are set.
 *
 * @param v - Object with the two nullable Date fields from Vendor
 */
export function isFullyVerified(v: {
  emailVerifiedAt: Date | null;
  whatsappVerifiedAt: Date | null;
}) {
  return Boolean(v.emailVerifiedAt && v.whatsappVerifiedAt);
}

/**
 * Human-readable channel name for UI copy.
 * @param channel - EMAIL | WHATSAPP
 */
export function channelLabel(channel: VerificationChannel) {
  return channel === "EMAIL" ? "email" : "WhatsApp";
}

/**
 * Success toast / paragraph after a public resend.
 * @param channel - Which link was just sent
 */
export function resendSuccessMessage(channel: VerificationChannel) {
  return `A new ${channelLabel(channel)} verification link has been sent. It expires in 24 hours.`;
}
