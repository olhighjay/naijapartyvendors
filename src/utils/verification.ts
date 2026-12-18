/**
 * Small shared helpers for email verification (no DB access).
 * Heavier logic lives in `@/services/verification`.
 */

/** Which channel a verification token belongs to (EMAIL is the only active path). */
export type VerificationChannel = "EMAIL" | "WHATSAPP";

/**
 * How long a verification link stays valid: 24 hours.
 * Stored as milliseconds for easy Date math.
 */
export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

/**
 * True when the vendor has completed registration verification (email).
 */
export function isFullyVerified(v: {
  emailVerifiedAt: Date | null;
  whatsappVerifiedAt?: Date | null;
}) {
  return Boolean(v.emailVerifiedAt);
}

/**
 * Human-readable channel name for UI copy.
 */
export function channelLabel(channel: VerificationChannel) {
  return channel === "EMAIL" ? "email" : "WhatsApp";
}

/**
 * Success toast / paragraph after a public resend.
 */
export function resendSuccessMessage(channel: VerificationChannel = "EMAIL") {
  return `A new ${channelLabel(channel)} verification link has been sent. It expires in 24 hours.`;
}
