export type RegisterCategoryOption = { id: string; name: string };

export type RegisterDraft = {
  contactName: string;
  businessName: string;
  email: string;
  state: string;
  lga: string;
  city: string;
  address: string;
  latitude: string;
  longitude: string;
  description: string;
  minPrice: string;
  maxPrice: string;
  /** Digits after the locked 234 prefix. */
  whatsappLocal: string;
  categoryId: string;
};
