/**
 * Vendor email / WhatsApp verification service.
 *
 * Flow after registration:
 * 1. `issueRegistrationVerifications` creates an EMAIL token and sends the link
 * 2. User opens `/verify/[token]` → `consumeVerificationToken`
 * 3. On successful EMAIL verify, we automatically `issueWhatsAppVerification`
 * 4. After both are verified, admin sees “Pending review” and can approve
 *
 * Tokens live in the `VendorVerification` table; Vendor gets
 * `emailVerifiedAt` / `whatsappVerifiedAt` timestamps when consumed.
 */
import { randomBytes } from "node:crypto";
import type { VerificationChannel } from "@/generated/prisma/client";
import { DomainError } from "@/utils/errors";
import { verificationUrl } from "@/utils/app-url";
import {
  VERIFICATION_TTL_MS,
  channelLabel,
  isFullyVerified,
} from "@/utils/verification";
import { prisma } from "@/services/db";
import { sendEmail } from "@/services/mail";
import { getSettings } from "@/services/settings";
import { sendWhatsAppText } from "@/services/whatsapp-notify";

// Re-export helpers so callers can import from this service module
export { VERIFICATION_TTL_MS, channelLabel, isFullyVerified };

/**
 * Discriminated union describing what happened when a verify link was opened.
 * The public verify page switches UI based on `status`.
 */
export type VerificationOutcome =
  | {
      status: "verified"; // first successful use of a valid token
      channel: VerificationChannel;
      bothVerified: boolean;
      businessName: string;
      /** Set when email verification triggers the WhatsApp link. */
      whatsappLinkSent?: boolean;
      whatsappLinkError?: string;
    }
  | {
      status: "already_verified"; // link opened again after channel was verified
      channel: VerificationChannel;
      bothVerified: boolean;
      businessName: string;
      whatsappLinkSent?: boolean;
      whatsappLinkError?: string;
    }
  | {
      status: "expired"; // past expiresAt or already marked used
      channel: VerificationChannel;
      token: string; // kept so the UI can offer “resend”
      businessName: string;
    }
  | { status: "invalid" }; // unknown token / wrong order (WA before email)

/** Cryptographically random 64-char hex string used in the verify URL */
function newToken() {
  return randomBytes(32).toString("hex");
}

/**
 * Compute expiry timestamp = now + TTL (default 24h).
 * @param from - Start time (defaults to now)
 */
function expiresAt(from = new Date()) {
  return new Date(from.getTime() + VERIFICATION_TTL_MS);
}

/**
 * Create a new verification token for a vendor + channel.
 * Marks any previous unused tokens for that channel as used so only the latest link works.
 *
 * @param vendorId - Vendor.id
 * @param channel  - EMAIL or WHATSAPP
 * @returns The created VendorVerification row (includes `.token`)
 */
async function createToken(vendorId: string, channel: VerificationChannel) {
  // Invalidate unused tokens for this channel so only the latest link works.
  await prisma.vendorVerification.updateMany({
    where: { vendorId, channel, usedAt: null },
    data: { usedAt: new Date() },
  });

  return prisma.vendorVerification.create({
    data: {
      vendorId,
      channel,
      token: newToken(),
      expiresAt: expiresAt(),
    },
  });
}

/**
 * Send the verification URL over email or WhatsApp Cloud API.
 * If SMTP / WA env vars are missing, the mail/whatsapp helpers log the link to the console.
 *
 * @param opts.channel        - EMAIL → nodemailer; WHATSAPP → Meta Cloud API
 * @param opts.businessName   - Used in message copy
 * @param opts.email          - Required for EMAIL channel
 * @param opts.whatsappNumber - Digits (234…) for WA channel
 * @param opts.token          - Raw token embedded in `/verify/{token}`
 */
async function sendChannelLink(opts: {
  channel: VerificationChannel;
  businessName: string;
  email: string | null;
  whatsappNumber: string;
  token: string;
}) {
  const link = verificationUrl(opts.token); // absolute URL using APP_URL
  const settings = await getSettings();
  const site = settings.siteName || "Naija Party Vendors";

  if (opts.channel === "EMAIL") {
    if (!opts.email?.trim()) {
      return { ok: false as const, error: "No email on this listing." };
    }
    const subject = `Verify your email for ${opts.businessName}`;
    // Plain-text fallback for clients that strip HTML
    const text = [
      `Hello,`,
      ``,
      `Please verify the email for ${opts.businessName} on ${site}.`,
      `This link expires in 24 hours:`,
      link,
      ``,
      `If you did not submit this listing, you can ignore this message.`,
    ].join("\n");
    const html = `
      <p>Hello,</p>
      <p>Please verify the email for <strong>${opts.businessName}</strong> on ${site}.</p>
      <p><a href="${link}">Verify email</a></p>
      <p>This link expires in 24 hours.</p>
      <p>If you did not submit this listing, you can ignore this message.</p>
    `;
    return sendEmail({ to: opts.email.trim(), subject, text, html });
  }

  // WhatsApp path
  const body = [
    `${site}: please verify WhatsApp for ${opts.businessName}.`,
    `Tap this link within 24 hours:`,
    link,
  ].join("\n");
  return sendWhatsAppText({ toDigits234: opts.whatsappNumber, body });
}

/**
 * After registration: create + send the EMAIL verification only.
 * WhatsApp is intentionally delayed until email succeeds.
 *
 * @param vendorId - Newly created Vendor.id
 * @returns Whether the email send succeeded (and optional error text)
 */
export async function issueRegistrationVerifications(vendorId: string) {
  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
  if (!vendor) throw new DomainError("Vendor not found.");
  if (!vendor.email?.trim()) {
    throw new DomainError("Business email is required for verification.", "email");
  }

  const emailToken = await createToken(vendorId, "EMAIL");
  const emailSend = await sendChannelLink({
    channel: "EMAIL",
    businessName: vendor.businessName,
    email: vendor.email,
    whatsappNumber: vendor.whatsappNumber,
    token: emailToken.token,
  });

  return {
    emailSent: emailSend.ok,
    emailError: emailSend.ok ? undefined : emailSend.error,
  };
}

/**
 * Send WhatsApp verification only after email is already verified.
 *
 * @param vendorId - Vendor.id
 * @returns sent/skipped flags + optional error (skipped = nothing to do / not ready)
 */
export async function issueWhatsAppVerification(vendorId: string) {
  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
  if (!vendor) throw new DomainError("Vendor not found.");

  // Gate: email must come first
  if (!vendor.emailVerifiedAt) {
    return {
      sent: false as const,
      skipped: true as const,
      error: "Email must be verified before a WhatsApp link can be sent.",
    };
  }

  // Already done — nothing to send
  if (vendor.whatsappVerifiedAt) {
    return { sent: false as const, skipped: true as const, error: undefined };
  }

  const token = await createToken(vendorId, "WHATSAPP");
  const sent = await sendChannelLink({
    channel: "WHATSAPP",
    businessName: vendor.businessName,
    email: vendor.email,
    whatsappNumber: vendor.whatsappNumber,
    token: token.token,
  });

  return {
    sent: sent.ok,
    skipped: false as const,
    error: sent.ok ? undefined : sent.error,
  };
}

/**
 * Consume a verification token from the public `/verify/[token]` page.
 *
 * Side effects on success:
 * - Marks the token used
 * - Sets Vendor.emailVerifiedAt or whatsappVerifiedAt
 * - If EMAIL just verified → auto-sends WhatsApp link
 *
 * @param token - The hex token from the URL
 */
export async function consumeVerificationToken(token: string): Promise<VerificationOutcome> {
  const record = await prisma.vendorVerification.findUnique({
    where: { token },
    include: {
      vendor: {
        select: {
          id: true,
          businessName: true,
          emailVerifiedAt: true,
          whatsappVerifiedAt: true,
        },
      },
    },
  });

  // Unknown token string
  if (!record) return { status: "invalid" };

  const channel = record.channel;

  // Has this channel already been verified on the vendor?
  const already =
    channel === "EMAIL"
      ? Boolean(record.vendor.emailVerifiedAt)
      : Boolean(record.vendor.whatsappVerifiedAt);

  if (already) {
    const fresh = await prisma.vendor.findUniqueOrThrow({
      where: { id: record.vendorId },
      select: {
        id: true,
        businessName: true,
        emailVerifiedAt: true,
        whatsappVerifiedAt: true,
      },
    });
    let whatsappLinkSent: boolean | undefined;
    let whatsappLinkError: string | undefined;
    // Re-opening an email link: still try to push WhatsApp if needed
    if (channel === "EMAIL" && !fresh.whatsappVerifiedAt) {
      const wa = await issueWhatsAppVerification(fresh.id);
      whatsappLinkSent = wa.sent;
      whatsappLinkError = wa.error;
    }
    return {
      status: "already_verified",
      channel,
      bothVerified: isFullyVerified(fresh),
      businessName: fresh.businessName,
      whatsappLinkSent,
      whatsappLinkError,
    };
  }

  // Used or past expiry → show resend UI
  if (record.usedAt || record.expiresAt.getTime() <= Date.now()) {
    return {
      status: "expired",
      channel,
      token: record.token,
      businessName: record.vendor.businessName,
    };
  }

  // WhatsApp links are only valid after email verification.
  if (channel === "WHATSAPP" && !record.vendor.emailVerifiedAt) {
    return { status: "invalid" };
  }

  // Stamp the correct verified-at column
  const data =
    channel === "EMAIL"
      ? { emailVerifiedAt: new Date() }
      : { whatsappVerifiedAt: new Date() };

  // Atomically: burn the token + update the vendor
  await prisma.$transaction([
    prisma.vendorVerification.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.vendor.update({
      where: { id: record.vendorId },
      data,
    }),
  ]);

  // After email verify → kick off WhatsApp automatically
  let whatsappLinkSent: boolean | undefined;
  let whatsappLinkError: string | undefined;
  if (channel === "EMAIL") {
    const wa = await issueWhatsAppVerification(record.vendorId);
    whatsappLinkSent = wa.sent;
    whatsappLinkError = wa.error;
  }

  const fresh = await prisma.vendor.findUniqueOrThrow({
    where: { id: record.vendorId },
    select: { businessName: true, emailVerifiedAt: true, whatsappVerifiedAt: true },
  });

  return {
    status: "verified",
    channel,
    bothVerified: isFullyVerified(fresh),
    businessName: fresh.businessName,
    whatsappLinkSent,
    whatsappLinkError,
  };
}

/**
 * Admin: resend the verification link for the step the vendor has not completed yet
 * (email first, then WhatsApp). Used from the vendors table menu / detail page.
 *
 * @param vendorId - Vendor.id
 * @returns Which channel was sent + business name for toast copy
 * @throws DomainError if vendor missing, not PENDING, already fully verified, or send failed
 */
export async function adminResendPendingVerification(vendorId: string) {
  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
  if (!vendor) throw new DomainError("Vendor not found.");
  if (vendor.status !== "PENDING") {
    throw new DomainError("Verification links can only be resent for pending vendors.");
  }

  // Still need email
  if (!vendor.emailVerifiedAt) {
    const result = await issueRegistrationVerifications(vendorId);
    if (!result.emailSent) {
      throw new DomainError(result.emailError || "Could not send the email verification link.");
    }
    return {
      channel: "EMAIL" as const,
      businessName: vendor.businessName,
    };
  }

  // Email done, WhatsApp outstanding
  if (!vendor.whatsappVerifiedAt) {
    const result = await issueWhatsAppVerification(vendorId);
    if (result.skipped) {
      throw new DomainError(
        result.error || "WhatsApp verification is not available for this vendor.",
      );
    }
    if (!result.sent) {
      throw new DomainError(result.error || "Could not send the WhatsApp verification link.");
    }
    return {
      channel: "WHATSAPP" as const,
      businessName: vendor.businessName,
    };
  }

  // Both done → admin should review, not resend
  throw new DomainError(
    "This vendor has completed email and WhatsApp verification and is awaiting review.",
  );
}

/**
 * Public resend: user has an expired (or still-valid unused) token and asks for a new link.
 * We look up the old token only to learn vendorId + channel, then create a fresh token.
 *
 * @param token - Token from the expired verify URL
 */
export async function resendVerificationFromToken(token: string) {
  const record = await prisma.vendorVerification.findUnique({
    where: { token },
    include: {
      vendor: {
        select: {
          id: true,
          businessName: true,
          email: true,
          whatsappNumber: true,
          emailVerifiedAt: true,
          whatsappVerifiedAt: true,
        },
      },
    },
  });

  if (!record) throw new DomainError("This verification link is not valid.");

  const channel = record.channel;
  const already =
    channel === "EMAIL"
      ? Boolean(record.vendor.emailVerifiedAt)
      : Boolean(record.vendor.whatsappVerifiedAt);

  // Nothing to resend — already verified on this channel
  if (already) {
    return {
      alreadyVerified: true as const,
      channel,
      bothVerified: isFullyVerified(record.vendor),
      businessName: record.vendor.businessName,
    };
  }

  if (channel === "WHATSAPP" && !record.vendor.emailVerifiedAt) {
    throw new DomainError(
      "Verify your email first. The WhatsApp link is only sent after email confirmation.",
    );
  }

  // New token + send on the same channel
  const fresh = await createToken(record.vendorId, channel);
  const sent = await sendChannelLink({
    channel,
    businessName: record.vendor.businessName,
    email: record.vendor.email,
    whatsappNumber: record.vendor.whatsappNumber,
    token: fresh.token,
  });

  if (!sent.ok) {
    throw new DomainError(sent.error || "Could not send a new verification link.");
  }

  return {
    alreadyVerified: false as const,
    channel,
    businessName: record.vendor.businessName,
    sent: true as const,
  };
}
