import { DEFAULT_WHATSAPP_TEMPLATE } from "@/utils/settings";

export { DEFAULT_WHATSAPP_TEMPLATE };

/** Fill the `{business name}` placeholder in a message template. */
export function renderWhatsAppMessage(
  template: string | null | undefined,
  businessName: string,
): string {
  const source = template?.trim() ? template : DEFAULT_WHATSAPP_TEMPLATE;
  return source.replace(/\{business name\}/gi, () => businessName);
}

/**
 * Build the wa.me enquiry link (SDD 7.6).
 * `numberDigits234` is the stored value: digits only, starting with 234.
 * An empty template falls back to the SDD default.
 */
export function buildWhatsAppUrl(
  numberDigits234: string,
  template: string | null | undefined,
  businessName: string,
): string {
  const digits = numberDigits234.replace(/\D/g, "");
  const text = renderWhatsAppMessage(template, businessName);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
