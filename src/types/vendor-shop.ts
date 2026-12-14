/**
 * Types for the admin vendor shop / product-style detail view.
 */

export type VendorShopImage = {
  id: string;
  storagePath: string;
  altText: string;
};

export type VendorShopVideo = {
  id: string;
  storagePath: string;
  durationSeconds: number;
};

export type VendorShopReview = {
  id: string;
  reviewerName: string;
  score: number;
  comment: string | null;
  status: "PUBLISHED" | "FLAGGED" | "DELETED";
  flagReason: "UNTRUE" | "MISLEADING" | "SPAM" | "OTHER" | null;
  createdAt: string; // ISO string across the server→client boundary
};

export type VendorShopDetail = {
  id: string;
  businessName: string;
  email: string | null;
  description: string;
  whatsappNumber: string;
  state: string;
  lga: string;
  city: string;
  address: string | null;
  priceNote: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  logoPath: string | null;
  status: string;
  emailVerifiedAt: string | null;
  whatsappVerifiedAt: string | null;
  ratingAverage: number;
  ratingCount: number;
  category: { name: string };
  images: VendorShopImage[];
  videos: VendorShopVideo[];
  reviews: VendorShopReview[];
};
