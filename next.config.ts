import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  // Cookie sessions + Prisma reads are request-bound; keep classic dynamic rendering.
  turbopack: {
    root: path.join(__dirname),
  },
  // Vendor edit/register can send up to 10 × 5 MB images (+ logo) via FormData.
  experimental: {
    serverActions: {
      bodySizeLimit: "60mb",
    },
  },
};

export default nextConfig;
