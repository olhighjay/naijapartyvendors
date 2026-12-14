/**
 * Support ticket helpers: tokens, reply-to addresses, status labels.
 */
import { randomBytes } from "node:crypto";
import type { SupportTicketStatus } from "@/generated/prisma/client";

export function createSupportPublicToken() {
  return randomBytes(18).toString("base64url");
}

/** Host used in Message-ID / Reply-To local-part routing. */
export function supportMailHost() {
  const from = process.env.SMTP_FROM?.trim() ?? "";
  const angle = from.match(/<([^>]+)>/);
  const addr = (angle?.[1] ?? from).trim();
  const at = addr.lastIndexOf("@");
  if (at > 0) return addr.slice(at + 1).toLowerCase();

  try {
    return new URL(process.env.APP_URL || "http://localhost:3000").hostname;
  } catch {
    return "localhost";
  }
}

/**
 * Plus-address Reply-To so inbound providers can route by recipient:
 * support+{token}@domain  (or SUPPORT_INBOUND_LOCAL_PART+token@SUPPORT_INBOUND_DOMAIN)
 */
export function supportReplyToAddress(publicToken: string) {
  const configured = process.env.SUPPORT_INBOUND_ADDRESS?.trim();
  if (configured?.includes("@")) {
    const [local, domain] = configured.split("@");
    const base = local.includes("+") ? local.slice(0, local.indexOf("+")) : local;
    return `${base}+${publicToken}@${domain}`;
  }

  const local = (process.env.SUPPORT_INBOUND_LOCAL_PART ?? "support").trim() || "support";
  const domain =
    process.env.SUPPORT_INBOUND_DOMAIN?.trim() || supportMailHost();
  return `${local}+${publicToken}@${domain}`;
}

/** Extract publicToken from a To/Delivered-To address like support+TOKEN@host */
export function extractSupportTokenFromAddress(address: string): string | null {
  const cleaned = address.trim();
  const email = cleaned.match(/<?([^<>\s]+@[^<>\s]+)>?/)?.[1] ?? cleaned;
  const local = email.split("@")[0] ?? "";
  const plus = local.indexOf("+");
  if (plus < 0) return null;
  // Preserve token case — public tokens are base64url and case-sensitive.
  const token = local.slice(plus + 1).trim();
  return token || null;
}

export function supportMessageId(messageId: string) {
  return `<support-msg-${messageId}@${supportMailHost()}>`;
}

export function supportTicketStatusLabel(status: SupportTicketStatus): string {
  switch (status) {
    case "OPEN":
      return "Open";
    case "AWAITING_CUSTOMER":
      return "Awaiting customer";
    case "AWAITING_SUPPORT":
      return "Awaiting support";
    case "CLOSED":
      return "Closed";
    default:
      return status;
  }
}

export function appBaseUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export function supportTicketPublicUrl(publicToken: string) {
  return `${appBaseUrl()}/support/tickets/${publicToken}`;
}
