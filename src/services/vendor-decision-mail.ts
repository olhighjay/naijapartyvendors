/**
 * Transactional emails sent when an admin approves or rejects a vendor listing.
 * Uses the shared mail helper — if SMTP is not configured, the payload is logged.
 */
import { sendEmail, type SendEmailResult } from "@/services/mail";
import { getSettings } from "@/services/settings";
import { getAppUrl } from "@/utils/app-url";

type DecisionMailVendor = {
  businessName: string;
  email: string | null;
  slug: string;
};

/**
 * Notify the vendor that their listing is live on the public directory.
 * Skips quietly when no email is on file.
 */
export async function sendVendorApprovalEmail(
  vendor: DecisionMailVendor,
): Promise<SendEmailResult | { ok: true; skipped: true }> {
  const to = vendor.email?.trim();
  if (!to) return { ok: true, skipped: true };

  const settings = await getSettings();
  const site = settings.siteName || "Naija Party Vendors";
  const listingUrl = `${getAppUrl()}/vendors/${encodeURIComponent(vendor.slug)}`;

  const subject = `Your listing was approved — ${vendor.businessName}`;
  const text = [
    `Hello,`,
    ``,
    `Good news — “${vendor.businessName}” has been approved and is now live on ${site}.`,
    ``,
    `View your listing:`,
    listingUrl,
    ``,
    `Visitors can find you in the directory and reach you on WhatsApp.`,
    ``,
    `Thank you for listing with ${site}.`,
  ].join("\n");

  const html = `
    <p>Hello,</p>
    <p>Good news — <strong>${escapeHtml(vendor.businessName)}</strong> has been approved and is now live on ${escapeHtml(site)}.</p>
    <p><a href="${listingUrl}">View your listing</a></p>
    <p>Visitors can find you in the directory and reach you on WhatsApp.</p>
    <p>Thank you for listing with ${escapeHtml(site)}.</p>
  `;

  return sendEmail({ to, subject, text, html });
}

/**
 * Notify the vendor that their listing was rejected.
 * Includes the optional admin reason when provided.
 * Skips quietly when no email is on file.
 */
export async function sendVendorRejectionEmail(
  vendor: DecisionMailVendor,
  reason: string | null,
): Promise<SendEmailResult | { ok: true; skipped: true }> {
  const to = vendor.email?.trim();
  if (!to) return { ok: true, skipped: true };

  const settings = await getSettings();
  const site = settings.siteName || "Naija Party Vendors";
  const trimmedReason = reason?.trim() || null;
  const contact = settings.contactEmail?.trim();

  const subject = `Update on your listing — ${vendor.businessName}`;
  const textLines = [
    `Hello,`,
    ``,
    `Thank you for submitting “${vendor.businessName}” to ${site}.`,
    `After review, we are unable to approve this listing at this time.`,
  ];
  if (trimmedReason) {
    textLines.push(``, `Reason:`, trimmedReason);
  }
  textLines.push(``);
  if (contact) {
    textLines.push(`If you have questions, reply to this email or contact ${contact}.`);
  } else {
    textLines.push(`If you have questions, reply to this email.`);
  }
  textLines.push(``, `— ${site}`);

  const reasonHtml = trimmedReason
    ? `<p><strong>Reason:</strong></p><p>${escapeHtml(trimmedReason)}</p>`
    : "";
  const contactHtml = contact
    ? `<p>If you have questions, reply to this email or contact <a href="mailto:${escapeHtml(contact)}">${escapeHtml(contact)}</a>.</p>`
    : `<p>If you have questions, reply to this email.</p>`;

  const html = `
    <p>Hello,</p>
    <p>Thank you for submitting <strong>${escapeHtml(vendor.businessName)}</strong> to ${escapeHtml(site)}.</p>
    <p>After review, we are unable to approve this listing at this time.</p>
    ${reasonHtml}
    ${contactHtml}
    <p>— ${escapeHtml(site)}</p>
  `;

  return sendEmail({ to, subject, text: textLines.join("\n"), html });
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
