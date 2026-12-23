import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: `npm run build` writes the whole site as plain files into out/, which Vercel (or any static host)
  // serves as it is. Cache Components and Partial Prefetching are not supported with `output: "export"`.
  // `trailingSlash` emits route/index.html, so every page has one address that ends in a slash.
  output: "export",
  trailingSlash: true,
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
