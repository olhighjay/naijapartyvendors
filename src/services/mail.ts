import nodemailer from "nodemailer";
import { getSettings } from "@/services/settings";

export type SendEmailResult = { ok: true } | { ok: false; error: string };

export type SendEmailOptions = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  /** Overrides the default site contactEmail Reply-To */
  replyTo?: string;
  /** Extra RFC headers (Message-ID, In-Reply-To, References, …) */
  headers?: Record<string, string>;
};

function smtpConfigured() {
  return Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_FROM?.trim());
}

async function getTransport() {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.SMTP_FROM?.trim();
  if (!host || !from) return null;

  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user && pass ? { user, pass } : undefined,
  });
}

/** Send a transactional email. Logs the payload when SMTP is not configured. */
export async function sendEmail(opts: SendEmailOptions): Promise<SendEmailResult> {
  const transport = await getTransport();
  if (!transport) {
    console.info(
      `[mail] SMTP not configured — would send to ${opts.to}\nSubject: ${opts.subject}\nReply-To: ${opts.replyTo ?? "(default)"}\n${opts.text}`,
    );
    return { ok: true };
  }

  try {
    const settings = await getSettings();
    await transport.sendMail({
      from: process.env.SMTP_FROM!.trim(),
      to: opts.to,
      subject: opts.subject,
      text: opts.text,
      html: opts.html,
      replyTo: opts.replyTo ?? (settings.contactEmail || undefined),
      headers: opts.headers,
    });
    return { ok: true };
  } catch (err) {
    console.error(err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Email could not be sent.",
    };
  }
}

export function isSmtpConfigured() {
  return smtpConfigured();
}
