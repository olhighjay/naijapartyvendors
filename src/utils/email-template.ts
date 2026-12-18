/**
 * Shared HTML layout for transactional emails.
 * Table-based, inline styles — calm, branded, client-safe.
 */
import { absoluteUrl } from "@/utils/app-url";

const BRAND = {
  primary: "#1c5b4e",
  ink: "#1a1f2e",
  muted: "#6b7280",
  border: "#e5e7eb",
  soft: "#f3f5f4",
  white: "#ffffff",
} as const;

/** Public logo path — must be absolute in emails for client loading. */
const SITE_LOGO_SRC = "/images/logo.png";

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function emailButton(href: string, label: string) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px">
      <tr>
        <td style="border-radius:8px;background:${BRAND.primary}">
          <a href="${escapeHtml(href)}"
            style="display:inline-block;padding:12px 22px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;line-height:1.3;color:${BRAND.white};text-decoration:none;border-radius:8px">
            ${escapeHtml(label)}
          </a>
        </td>
      </tr>
    </table>`;
}

export type TransactionalEmailOptions = {
  siteName: string;
  /** Optional short heading above the body */
  heading?: string;
  /** Main HTML body (already escaped / trusted fragments) */
  bodyHtml: string;
  /** Primary call-to-action */
  cta?: { href: string; label: string };
  /** Muted note under the CTA (expiry, ignore if unexpected, etc.) */
  note?: string;
  /** Shown in the footer; defaults to siteName */
  footer?: string;
};

/**
 * Wrap content in a calm branded shell used across all product emails.
 */
export function renderTransactionalEmail(opts: TransactionalEmailOptions): string {
  const site = escapeHtml(opts.siteName.trim() || "Naija Party Vendors");
  const heading = opts.heading?.trim()
    ? `<h1 style="margin:0 0 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:20px;font-weight:600;line-height:1.35;color:${BRAND.ink}">${escapeHtml(opts.heading.trim())}</h1>`
    : "";
  const cta = opts.cta ? emailButton(opts.cta.href, opts.cta.label) : "";
  const note = opts.note?.trim()
    ? `<p style="margin:20px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.55;color:${BRAND.muted}">${escapeHtml(opts.note.trim())}</p>`
    : "";
  const footer = escapeHtml(
    (opts.footer ?? opts.siteName).trim() || "Naija Party Vendors",
  );

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <title>${site}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.soft};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.soft}">
    <tr>
      <td align="center" style="padding:32px 16px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:${BRAND.white};border:1px solid ${BRAND.border};border-radius:12px;overflow:hidden">
          <tr>
            <td style="height:4px;line-height:4px;font-size:0;background:${BRAND.primary}">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:28px 32px 8px">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;padding-right:12px">
                    <img
                      src="${escapeHtml(absoluteUrl(SITE_LOGO_SRC))}"
                      alt="${site}"
                      width="40"
                      height="40"
                      style="display:block;width:40px;height:40px;border:0;outline:none;text-decoration:none;object-fit:contain"
                    />
                  </td>
                  <td style="vertical-align:middle">
                    <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND.primary}">
                      ${site}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:12px 32px 32px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.65;color:${BRAND.ink}">
              ${heading}
              ${opts.bodyHtml}
              ${cta}
              ${note}
            </td>
          </tr>
          <tr>
            <td style="padding:0 32px 28px">
              <div style="border-top:1px solid ${BRAND.border};padding-top:18px">
                <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:${BRAND.muted}">
                  ${footer}
                </p>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Paragraph helper for consistent body spacing. */
export function emailParagraph(html: string) {
  return `<p style="margin:0 0 14px">${html}</p>`;
}

/**
 * Distinct callout for quoted / secondary content (user messages, notes, reasons).
 * Soft surface + slightly stronger weight so it reads apart from framing copy.
 */
export function emailQuote(text: string, label?: string) {
  const labelHtml = label?.trim()
    ? `<p style="margin:0 0 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:600;letter-spacing:0.06em;text-transform:uppercase;color:${BRAND.muted}">${escapeHtml(label.trim())}</p>`
    : "";
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 18px">
      <tr>
        <td style="padding:14px 16px;background:${BRAND.soft};border:1px solid ${BRAND.border};border-left:3px solid ${BRAND.primary};border-radius:8px">
          ${labelHtml}
          <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:500;line-height:1.65;color:#2a3142;white-space:pre-wrap">${escapeHtml(text.trim())}</div>
        </td>
      </tr>
    </table>`;
}
