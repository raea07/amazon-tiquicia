import { baseConfig } from "@yuntera/next-kit/config";
import type { NextConfig } from "next";

// Security headers and build options are shared by every app: see
// packages/next-kit/config.mjs. The shop asks for location (to mark a
// delivery address) and never for the camera.
//
// Typed links are off in the shop only: every page sits under the language
// segment `[lang]` (src/app/[lang]), so the framework would type each page's
// address as "/<language>/…" and refuse today's addresses ("/cuenta/casos"),
// which the proxy serves in Spanish. Addresses are written in their Spanish
// form and get their language from the shop's Link and `localePath`.
const nextConfig: NextConfig = {
  ...baseConfig({ app: "web", geolocation: true }),
  typedRoutes: false,
};

export default nextConfig;
