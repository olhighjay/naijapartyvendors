/** Fields the card needs (SDD 5.3). Matches a Vendor with category and images. */
export type VendorCardData = {
  slug: string;
  businessName: string;
  description: string;
  city: string;
  lga?: string | null;
  state: string;
  ratingAverage: number;
  ratingCount: number;
  priceNote?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  logoPath?: string | null;
  category: { name: string };
  images: { storagePath: string; altText: string }[];
};
