/**
 * Normalize inbound support-email webhook payloads.
 * Supports flat provider posts and Brevo inbound parsing (`items[]`).
 */
import { extractSupportTokenFromAddress } from "@/utils/support";

export type InboundSupportMessage = {
  toAddresses: string[];
  from: string;
  text: string;
  html: string;
  token: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function addressesFrom(value: unknown): string[] {
  if (!value) return [];
  if (typeof value === "string") {
    return value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
  }
  if (Array.isArray(value)) return value.flatMap(addressesFrom);
  const record = asRecord(value);
  if (!record) return [];
  const email =
    record.email ?? record.Email ?? record.Address ?? record.address;
  return typeof email === "string" && email.trim() ? [email.trim()] : [];
}

function firstString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value;
  }
  return "";
}

function htmlToText(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function tokenFromAddresses(addresses: string[]): string | null {
  for (const address of addresses) {
    const token = extractSupportTokenFromAddress(address);
    if (token) return token;
  }
  return null;
}

function messageFromRecord(
  payload: Record<string, unknown>,
): InboundSupportMessage {
  const toAddresses = [
    ...addressesFrom(payload.to),
    ...addressesFrom(payload.To),
    ...addressesFrom(payload.recipient),
    ...addressesFrom(payload.Recipients),
    ...addressesFrom(payload.envelope_to),
  ];
  const from =
    addressesFrom(payload.from)[0] ||
    addressesFrom(payload.From)[0] ||
    addressesFrom(payload.sender)[0] ||
    addressesFrom(payload.envelope_from)[0] ||
    "";
  const text = firstString(
    payload.text,
    payload["body-plain"],
    payload.stripped_text,
    payload.ExtractedMarkdownMessage,
    payload.RawTextBody,
  );
  const html = firstString(
    payload.html,
    payload["body-html"],
    payload.stripped_html,
    payload.RawHtmlBody,
  );
  const token =
    tokenFromAddresses(toAddresses) ||
    (typeof payload.token === "string" ? payload.token : null);

  return { toAddresses, from, text, html, token };
}

/** Flatten a webhook body into one or more inbound support messages. */
export function extractInboundSupportMessages(
  payload: Record<string, unknown>,
): InboundSupportMessage[] {
  const items = payload.items ?? payload.Items;
  if (Array.isArray(items) && items.length > 0) {
    return items
      .map(asRecord)
      .filter((item): item is Record<string, unknown> => Boolean(item))
      .map(messageFromRecord);
  }
  return [messageFromRecord(payload)];
}

export function inboundSupportBody(message: InboundSupportMessage): string {
  return (message.text || htmlToText(message.html)).trim();
}

export function inboundSupportFromEmail(from: string): string {
  return from.match(/[\w.+-]+@[\w.-]+\.\w+/)?.[0] ?? from;
}
