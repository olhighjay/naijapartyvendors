/**
 * Vendor email verification service.
 *
 * Flow after registration:
 * 1. `issueRegistrationVerifications` creates an EMAIL token and sends the link
 * 2. User opens `/verify/[token]` → `consumeVerificationToken`
 * 3. On successful EMAIL verify, the listing is ready for admin review
 *
 * Tokens live in the `VendorVerification` table; Vendor gets `emailVerifiedAt`
 * when consumed. WhatsApp number remains a contact field only (not verified).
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
import {
  emailParagraph,
  escapeHtml,
  renderTransactionalEmail,
} from "@/utils/email-template";

// Re-export helpers so callers can import from this service module
export { VERIFICATION_TTL_MS, channelLabel, isFullyVerified };

/**
 * Discriminated union describing what happened when a verify link was opened.
 * The public verify page switches UI based on `status`.
 */
export type VerificationOutcome =
  | {
      status: "verified";
      channel: VerificationChannel;
      bothVerified: boolean;
      businessName: string;
    }
  | {
      status: "already_verified";
      channel: VerificationChannel;
      bothVerified: boolean;
      businessName: string;
    }
  | {
      status: "expired";
      channel: VerificationChannel;
      token: string;
      businessName: string;
    }
  | { status: "invalid" };

/** Cryptographically random 64-char hex string used in the verify URL */
function newToken() {
  return randomBytes(32).toString("hex");
}

function expiresAt(from = new Date()) {
  return new Date(from.getTime() + VERIFICATION_TTL_MS);
}

/**
 * Create a new email verification token for a vendor.
 * Marks any previous unused EMAIL tokens as used so only the latest link works.
 */
async function createEmailToken(vendorId: string) {
  await prisma.vendorVerification.updateMany({
    where: { vendorId, channel: "EMAIL", usedAt: null },
    data: { usedAt: new Date() },
  });

  return prisma.vendorVerification.create({
    data: {
      vendorId,
      channel: "EMAIL",
      token: newToken(),
      expiresAt: expiresAt(),
    },
  });
}

async function sendEmailVerificationLink(opts: {
  businessName: string;
  email: string;
  token: string;
}) {
  const link = verificationUrl(opts.token);
  const settings = await getSettings();
  const site = settings.siteName || "Naija Party Vendors";
  const subject = `Verify your email for ${opts.businessName}`;
  const text = [
    `Hello,`,
    ``,
    `Please verify the email for ${opts.businessName} on ${site}.`,
    `This link expires in 24 hours:`,
    link,
    ``,
    `If you did not submit this listing, you can ignore this message.`,
  ].join("\n");
  const html = renderTransactionalEmail({
    siteName: site,
    heading: "Verify your email",
    bodyHtml: [
      emailParagraph("Hello,"),
      emailParagraph(
        `Please verify the email for <strong>${escapeHtml(opts.businessName)}</strong> on ${escapeHtml(site)}.`,
      ),
    ].join(""),
    cta: { href: link, label: "Verify email" },
    note: "This link expires in 24 hours. If you did not submit this listing, you can ignore this message.",
  });
  return sendEmail({ to: opts.email.trim(), subject, text, html });
}

/**
 * After registration: create + send the EMAIL verification link.
 */
export async function issueRegistrationVerifications(vendorId: string) {
  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
  if (!vendor) throw new DomainError("Vendor not found.");
  if (!vendor.email?.trim()) {
    throw new DomainError("Business email is required for verification.", "email");
  }

  const emailToken = await createEmailToken(vendorId);
  const emailSend = await sendEmailVerificationLink({
    businessName: vendor.businessName,
    email: vendor.email,
    token: emailToken.token,
  });

  return {
    emailSent: emailSend.ok,
    emailError: emailSend.ok ? undefined : emailSend.error,
  };
}

/**
 * Consume a verification token from the public `/verify/[token]` page.
 *
 * Side effects on success:
 * - Marks the token used
 * - Sets Vendor.emailVerifiedAt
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
        },
      },
    },
  });

  if (!record) return { status: "invalid" };

  // Legacy WhatsApp verification links are no longer used.
  if (record.channel !== "EMAIL") {
    if (record.vendor.emailVerifiedAt) {
      return {
        status: "already_verified",
        channel: "EMAIL",
        bothVerified: true,
        businessName: record.vendor.businessName,
      };
    }
    return { status: "invalid" };
  }

  const channel = record.channel;
  const already = Boolean(record.vendor.emailVerifiedAt);

  if (already) {
    return {
      status: "already_verified",
      channel,
      bothVerified: true,
      businessName: record.vendor.businessName,
    };
  }

  if (record.usedAt || record.expiresAt.getTime() <= Date.now()) {
    return {
      status: "expired",
      channel,
      token: record.token,
      businessName: record.vendor.businessName,
    };
  }

  await prisma.$transaction([
    prisma.vendorVerification.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.vendor.update({
      where: { id: record.vendorId },
      data: { emailVerifiedAt: new Date() },
    }),
  ]);

  const fresh = await prisma.vendor.findUniqueOrThrow({
    where: { id: record.vendorId },
    select: { businessName: true, emailVerifiedAt: true },
  });

  return {
    status: "verified",
    channel,
    bothVerified: isFullyVerified(fresh),
    businessName: fresh.businessName,
  };
}

/**
 * Admin: resend the email verification link when still outstanding.
 */
export async function adminResendPendingVerification(vendorId: string) {
  const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
  if (!vendor) throw new DomainError("Vendor not found.");
  if (vendor.status !== "PENDING") {
    throw new DomainError("Verification links can only be resent for pending vendors.");
  }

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

  throw new DomainError(
    "This vendor has verified their email and is awaiting review.",
  );
}

/**
 * Public resend: user has an expired token and asks for a new email link.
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
          emailVerifiedAt: true,
        },
      },
    },
  });

  if (!record) throw new DomainError("This verification link is not valid.");

  if (record.channel !== "EMAIL") {
    throw new DomainError(
      "This link is no longer used. Check your email for the verification message.",
    );
  }

  if (record.vendor.emailVerifiedAt) {
    return {
      alreadyVerified: true as const,
      channel: "EMAIL" as const,
      bothVerified: true,
      businessName: record.vendor.businessName,
    };
  }

  if (!record.vendor.email?.trim()) {
    throw new DomainError("No email on this listing.");
  }

  const fresh = await createEmailToken(record.vendorId);
  const sent = await sendEmailVerificationLink({
    businessName: record.vendor.businessName,
    email: record.vendor.email,
    token: fresh.token,
  });

  if (!sent.ok) {
    throw new DomainError(sent.error || "Could not send a new verification link.");
  }

  return {
    alreadyVerified: false as const,
    channel: "EMAIL" as const,
    businessName: record.vendor.businessName,
    sent: true as const,
  };
}
