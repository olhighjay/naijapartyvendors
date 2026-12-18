/**
 * Transactional emails for internal-user invites and password flows.
 */
import { sendEmail, type SendEmailResult } from "@/services/mail";
import { getSettings } from "@/services/settings";
import {
  adminInviteUrl,
  adminPasswordChangeCancelUrl,
  adminPasswordResetUrl,
} from "@/utils/app-url";
import {
  emailParagraph,
  emailQuote,
  escapeHtml,
  renderTransactionalEmail,
} from "@/utils/email-template";

export async function sendAdminInviteEmail(opts: {
  to: string;
  name: string;
  token: string;
  note?: string | null;
}): Promise<SendEmailResult> {
  const settings = await getSettings();
  const site = settings.siteName || "Naija Party Vendors";
  const link = adminInviteUrl(opts.token);
  const note = opts.note?.trim() || null;
  const subject = `Activate your ${site} admin account`;
  const text = [
    `Hello ${opts.name},`,
    ``,
    `You have been invited to join ${site} as an internal user.`,
    ...(note ? [``, `Note from the inviter:`, note] : []),
    ``,
    `Open this link to activate your account and set a password (expires in 72 hours):`,
    link,
    ``,
    `If you were not expecting this invite, you can ignore this email.`,
  ].join("\n");
  const noteHtml = note ? emailQuote(note, "Note from the inviter") : "";
  const html = renderTransactionalEmail({
    siteName: site,
    heading: "Activate your account",
    bodyHtml: [
      emailParagraph(`Hello ${escapeHtml(opts.name)},`),
      emailParagraph(
        `You have been invited to join <strong>${escapeHtml(site)}</strong> as an internal user.`,
      ),
      noteHtml,
    ].join(""),
    cta: { href: link, label: "Activate account" },
    note: "This link expires in 72 hours. If you were not expecting this invite, you can ignore this email.",
  });
  return sendEmail({ to: opts.to, subject, text, html });
}

export async function sendAdminPasswordResetEmail(opts: {
  to: string;
  name: string;
  token: string;
}): Promise<SendEmailResult> {
  const settings = await getSettings();
  const site = settings.siteName || "Naija Party Vendors";
  const link = adminPasswordResetUrl(opts.token);
  const subject = `Reset your ${site} password`;
  const text = [
    `Hello ${opts.name},`,
    ``,
    `We received a request to reset your password for ${site}.`,
    `Open this link to choose a new password (expires in 72 hours):`,
    link,
    ``,
    `If you did not request this, you can ignore this email.`,
  ].join("\n");
  const html = renderTransactionalEmail({
    siteName: site,
    heading: "Reset your password",
    bodyHtml: [
      emailParagraph(`Hello ${escapeHtml(opts.name)},`),
      emailParagraph(
        `We received a request to reset your password for <strong>${escapeHtml(site)}</strong>.`,
      ),
    ].join(""),
    cta: { href: link, label: "Choose a new password" },
    note: "This link expires in 72 hours. If you did not request this, you can ignore this email.",
  });
  return sendEmail({ to: opts.to, subject, text, html });
}

export async function sendAdminPasswordChangedEmail(opts: {
  to: string;
  name: string;
  cancelToken: string;
}): Promise<SendEmailResult> {
  const settings = await getSettings();
  const site = settings.siteName || "Naija Party Vendors";
  const link = adminPasswordChangeCancelUrl(opts.cancelToken);
  const subject = `Your ${site} password was changed`;
  const text = [
    `Hello ${opts.name},`,
    ``,
    `Your password for ${site} was just changed.`,
    `If this was you, no action is needed.`,
    `If you did not make this change, open this link within 72 hours to restore your previous password:`,
    link,
  ].join("\n");
  const html = renderTransactionalEmail({
    siteName: site,
    heading: "Password changed",
    bodyHtml: [
      emailParagraph(`Hello ${escapeHtml(opts.name)},`),
      emailParagraph(
        `Your password for <strong>${escapeHtml(site)}</strong> was just changed.`,
      ),
      emailParagraph("If this was you, no action is needed."),
    ].join(""),
    cta: { href: link, label: "Restore previous password" },
    note: "Only use this if you did not make the change. The link expires in 72 hours.",
  });
  return sendEmail({ to: opts.to, subject, text, html });
}
