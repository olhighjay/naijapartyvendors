import type { RegisterDraft } from "@/types/register-form";

export const emptyRegisterDraft: RegisterDraft = {
  contactName: "",
  businessName: "",
  email: "",
  state: "",
  lga: "",
  city: "",
  address: "",
  latitude: "",
  longitude: "",
  description: "",
  minPrice: "",
  maxPrice: "",
  whatsappLocal: "",
  categoryId: "",
};

export function registerFieldClass(invalid?: boolean) {
  return `field-control ${invalid ? "border-red-600" : ""}`.trim();
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
