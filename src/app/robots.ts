import type { MetadataRoute } from "next";
import { getAppUrl } from "@/utils/app-url";

export default function robots(): MetadataRoute.Robots {
  const base = getAppUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/", "/verify/"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
