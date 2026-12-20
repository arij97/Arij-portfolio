import { wgslTurbopackRule } from "@vgpu/wgsl/next";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static site in ./out, served by Cloudflare (wrangler.jsonc). Nothing runs on a server, so no API
  // routes, and images are served as they are: keep files in public/ small.
  output: "export",
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // WGSL shader for the glass ripple on featured screenshots, compiled by vgpu's own loader.
      "*.wgsl": wgslTurbopackRule(),
    },
  },
};

export default nextConfig;
