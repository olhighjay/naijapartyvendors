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

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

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
  const noteHtml = note
    ? `<p><strong>Note from the inviter:</strong><br>${escapeHtml(note).replace(/\n/g, "<br>")}</p>`
    : "";
  const html = `
    <p>Hello ${escapeHtml(opts.name)},</p>
    <p>You have been invited to join <strong>${escapeHtml(site)}</strong> as an internal user.</p>
    ${noteHtml}
    <p><a href="${link}">Activate your account and set a password</a></p>
    <p>This link expires in 72 hours.</p>
    <p>If you were not expecting this invite, you can ignore this email.</p>
  `;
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
  const html = `
    <p>Hello ${escapeHtml(opts.name)},</p>
    <p>We received a request to reset your password for <strong>${escapeHtml(site)}</strong>.</p>
    <p><a href="${link}">Choose a new password</a></p>
    <p>This link expires in 72 hours. If you did not request this, you can ignore this email.</p>
  `;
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
  const html = `
    <p>Hello ${escapeHtml(opts.name)},</p>
    <p>Your password for <strong>${escapeHtml(site)}</strong> was just changed.</p>
    <p>If this was you, no action is needed.</p>
    <p>If you did <strong>not</strong> make this change, <a href="${link}">restore your previous password</a> (link expires in 72 hours).</p>
  `;
  return sendEmail({ to: opts.to, subject, text, html });
}
