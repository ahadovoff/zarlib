import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Eski manzillar yangi o'zbekcha manzillarga (so'rov parametrlari, masalan ?email=, saqlanadi)
  async redirects() {
    return [
      { source: "/login", destination: "/kirish", permanent: true },
      { source: "/register", destination: "/royxatdan-otish", permanent: true },
      { source: "/kitoblar", destination: "/mening-kutubxonam", permanent: true },
    ]
  },
  // Kitob matnlari (content/kitoblar/*.json) fs orqali o'qiladi — internetdagi server funksiyalariga
  // albatta qo'shilsin. Mahalliy baza va yuklangan fayllar esa qo'shilmasin.
  outputFileTracingIncludes: {
    "/**": ["./content/kitoblar/**/*.json"],
  },
  outputFileTracingExcludes: {
    "/**": ["./data/**", "./uploads/**", "./.env*"],
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
