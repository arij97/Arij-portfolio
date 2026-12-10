import { wgslTurbopackRule } from "@vgpu/wgsl/next";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // WGSL shaders for the intro glass fractal, compiled by vgpu's own loader.
      "*.wgsl": wgslTurbopackRule(),
    },
  },
};

export default nextConfig;
