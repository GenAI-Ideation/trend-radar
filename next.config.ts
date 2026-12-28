import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["framer-motion", "lucide-react"],
  },
  outputFileTracingIncludes: {
    "/opengraph-image": [
      "./public/studio/fluted-glass.jpg",
      "./src/assets/fonts/*",
    ],
    "/trends/[slug]/opengraph-image": [
      "./public/studio/fluted-glass.jpg",
      "./src/assets/fonts/*",
    ],
  },
};

export default nextConfig;
