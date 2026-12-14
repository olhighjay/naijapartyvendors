/** Normalize Nigerian WhatsApp numbers to digits starting with 234. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");

  if (digits.startsWith("234") && digits.length === 13) {
    return digits;
  }

  if (digits.startsWith("0") && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }

  if (digits.length === 10) {
    return `234${digits}`;
  }

  return null;
}

/** Digits after the locked 234 country code for form inputs. */
export function toWhatsappLocal(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits.slice(3).slice(0, 10);
  if (digits.startsWith("0")) return digits.slice(1).slice(0, 10);
  return digits.slice(0, 10);
}

/**
 * Pretty WhatsApp / phone display for shop pages.
 * Example: `2347045432120` → `+234-704-5432-120`
 *
 * @param input - Any stored phone string (preferably normalized 234…)
 */
export function formatWhatsAppDisplay(input: string): string {
  const normalized = normalizePhone(input) ?? input.replace(/\D/g, "");
  if (normalized.startsWith("234") && normalized.length >= 13) {
    const rest = normalized.slice(3); // 10 digits
    return `+234-${rest.slice(0, 3)}-${rest.slice(3, 7)}-${rest.slice(7)}`;
  }
  if (normalized.length === 0) return "—";
  return `+${normalized}`;
}
