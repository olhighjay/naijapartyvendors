/**
 * Outbound support ticket emails with Reply-To + threading headers.
 */
import { sendEmail } from "@/services/mail";
import { getSettings } from "@/services/settings";
import {
  supportMessageId,
  supportReplyToAddress,
  supportTicketPublicUrl,
} from "@/utils/support";
import {
  emailParagraph,
  emailQuote,
  escapeHtml,
  renderTransactionalEmail,
} from "@/utils/email-template";

function subjectForTicket(subject: string, closed = false) {
  const base = subject.trim() || "Support request";
  return closed ? `Re: [Closed] ${base}` : `Re: ${base}`;
}

function buildTextBody(opts: {
  intro?: string;
  quotedBody?: string;
  outro?: string;
  body?: string;
}) {
  const parts: string[] = [];
  if (opts.intro?.trim()) parts.push(opts.intro.trim());
  if (opts.quotedBody?.trim()) {
    if (parts.length) parts.push("");
    parts.push(opts.quotedBody.trim());
  }
  if (opts.outro?.trim()) {
    if (parts.length) parts.push("");
    parts.push(opts.outro.trim());
  }
  if (opts.body?.trim()) {
    if (parts.length) parts.push("");
    parts.push(opts.body.trim());
  }
  return parts.join("\n");
}

function buildHtmlBody(opts: {
  intro?: string;
  quotedBody?: string;
  outro?: string;
  body?: string;
  quoteLabel?: string;
}) {
  const parts: string[] = [];
  if (opts.intro?.trim()) parts.push(emailParagraph(escapeHtml(opts.intro.trim())));
  if (opts.quotedBody?.trim()) {
    parts.push(emailQuote(opts.quotedBody, opts.quoteLabel));
  }
  if (opts.outro?.trim()) parts.push(emailParagraph(escapeHtml(opts.outro.trim())));
  if (opts.body?.trim()) parts.push(emailParagraph(escapeHtml(opts.body.trim())));
  return parts.join("");
}

export async function sendSupportTicketEmail(opts: {
  to: string;
  requesterName: string;
  subject: string;
  publicToken: string;
  messageId: string;
  /** Framing copy above a quoted message */
  intro?: string;
  /** Message content shown in a distinct quote block */
  quotedBody?: string;
  /** Framing copy below a quoted message */
  outro?: string;
  /** Full non-quoted body (e.g. closed notice) */
  body?: string;
  quoteLabel?: string;
  /** Prior message Message-IDs for References / In-Reply-To */
  inReplyTo?: string | null;
  references?: string[];
  closedNotice?: boolean;
}) {
  const settings = await getSettings();
  const site = settings.siteName || "Naija Party Vendors";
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

  const note = opts.closedNotice
    ? "This support ticket is closed. Replies to this email will not reopen it."
    : "Reply to this email to continue the conversation. The ticket stays open until support closes it.";

  const contentText = buildTextBody(opts);
  const text = [
    `Hi ${opts.requesterName},`,
    "",
    contentText,
    "",
    "—",
    note,
    `View this ticket: ${threadUrl}`,
    `Or reply to: ${replyTo}`,
  ].join("\n");

  const html = renderTransactionalEmail({
    siteName: site,
    heading: opts.closedNotice ? "Ticket closed" : "Support reply",
    bodyHtml: [
      emailParagraph(`Hi ${escapeHtml(opts.requesterName)},`),
      buildHtmlBody(opts),
    ].join(""),
    cta: { href: threadUrl, label: "View this ticket" },
    note,
  });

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
  const settings = await getSettings();
  const site = settings.siteName || "Naija Party Vendors";
  const threadUrl = supportTicketPublicUrl(opts.publicToken);
  const text = [
    `Hi ${opts.requesterName},`,
    "",
    "Thanks for writing. This support ticket is closed, so email replies are no longer accepted.",
    "If you still need help, please open a new support request on our website.",
    "",
    `Ticket link: ${threadUrl}`,
  ].join("\n");

  const html = renderTransactionalEmail({
    siteName: site,
    heading: "Ticket closed",
    bodyHtml: [
      emailParagraph(`Hi ${escapeHtml(opts.requesterName)},`),
      emailParagraph(
        "Thanks for writing. This support ticket is closed, so email replies are no longer accepted.",
      ),
      emailParagraph(
        "If you still need help, please open a new support request on our website.",
      ),
    ].join(""),
    cta: { href: threadUrl, label: "View ticket" },
  });

  return sendEmail({
    to: opts.to,
    subject: subjectForTicket(opts.subject, true),
    text,
    html,
    replyTo: undefined,
  });
}
