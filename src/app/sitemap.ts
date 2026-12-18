import type { MetadataRoute } from "next";
import { listActiveCategories } from "@/services/categories";
import { listApprovedVendorsForSitemap } from "@/services/vendors";
import { getAppUrl } from "@/utils/app-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getAppUrl();
  const [vendors, categories] = await Promise.all([
    listApprovedVendorsForSitemap(),
    listActiveCategories(),
  ]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/vendors`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/register`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/support`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const categoryPages: MetadataRoute.Sitemap = categories.map((category) => ({
    url: `${base}/categories/${encodeURIComponent(category.slug)}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const vendorPages: MetadataRoute.Sitemap = vendors.map((vendor) => ({
    url: `${base}/vendors/${encodeURIComponent(vendor.slug)}`,
    lastModified: vendor.updatedAt,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticPages, ...categoryPages, ...vendorPages];
}
