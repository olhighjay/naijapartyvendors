/**
 * Outbound support ticket emails with Reply-To + threading headers.
 */
import { sendEmail } from "@/services/mail";
import {
  supportMessageId,
  supportReplyToAddress,
  supportTicketPublicUrl,
} from "@/utils/support";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function subjectForTicket(subject: string, closed = false) {
  const base = subject.trim() || "Support request";
  return closed ? `Re: [Closed] ${base}` : `Re: ${base}`;
}

export async function sendSupportTicketEmail(opts: {
  to: string;
  requesterName: string;
  subject: string;
  publicToken: string;
  messageId: string;
  body: string;
  /** Prior message Message-IDs for References / In-Reply-To */
  inReplyTo?: string | null;
  references?: string[];
  closedNotice?: boolean;
}) {
  const replyTo = supportReplyToAddress(opts.publicToken);
  const threadUrl = supportTicketPublicUrl(opts.publicToken);
  const messageIdHeader = supportMessageId(opts.messageId);
  const references = [
    ...(opts.references ?? []),
    ...(opts.inReplyTo ? [opts.inReplyTo] : []),
  ].filter(Boolean);

  const headers: Record<string, string> = {
    "Message-ID": messageIdHeader,
  };
  if (opts.inReplyTo) headers["In-Reply-To"] = opts.inReplyTo;
  if (references.length > 0) headers.References = references.join(" ");

  const intro = opts.closedNotice
    ? "This support ticket is closed. Replies to this email will not reopen it."
    : "Reply to this email to continue the conversation. The ticket stays open until support closes it.";

  const text = [
    `Hi ${opts.requesterName},`,
    "",
    opts.body.trim(),
    "",
    "—",
    intro,
    `View this ticket: ${threadUrl}`,
    `Or reply to: ${replyTo}`,
  ].join("\n");

  const html = `
    <p>Hi ${escapeHtml(opts.requesterName)},</p>
    <div style="white-space:pre-wrap;line-height:1.5">${escapeHtml(opts.body.trim())}</div>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0" />
    <p style="color:#6b7280;font-size:13px">${escapeHtml(intro)}</p>
    <p style="color:#6b7280;font-size:13px">
      <a href="${escapeHtml(threadUrl)}">View this ticket</a>
    </p>
  `;

  return sendEmail({
    to: opts.to,
    subject: subjectForTicket(opts.subject, opts.closedNotice),
    text,
    html,
    replyTo,
    headers,
  });
}

export async function sendSupportClosedAutoReply(opts: {
  to: string;
  requesterName: string;
  subject: string;
  publicToken: string;
}) {
  const threadUrl = supportTicketPublicUrl(opts.publicToken);
  const text = [
    `Hi ${opts.requesterName},`,
    "",
    "Thanks for writing. This support ticket is closed, so email replies are no longer accepted.",
    "If you still need help, please open a new support request on our website.",
    "",
    `Ticket link: ${threadUrl}`,
  ].join("\n");

  return sendEmail({
    to: opts.to,
    subject: subjectForTicket(opts.subject, true),
    text,
    html: `<p>Hi ${escapeHtml(opts.requesterName)},</p>
      <p>Thanks for writing. This support ticket is closed, so email replies are no longer accepted.</p>
      <p>If you still need help, please open a new support request on our website.</p>
      <p><a href="${escapeHtml(threadUrl)}">View ticket</a></p>`,
    replyTo: undefined,
  });
}
