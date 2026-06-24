import type { NextConfig } from "next";

const posthogHost =
  process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";
const posthogAssetsHost = posthogHost.replace("us.i.", "us-assets.i.");

const nextConfig: NextConfig = {
  // pdf-parse (and its pdfjs-dist dependency) read worker/font assets from disk
  // at runtime — keep them as external CommonJS so the server bundle resolves
  // them from node_modules instead of trying to bundle them. Used by the
  // resume-extraction route (feature 07). @react-pdf/renderer (+ its pdfkit /
  // fontkit deps) likewise read packaged font/AFM data and don't bundle cleanly,
  // so it's external too — used by the resume-generation route (feature 08).
  serverExternalPackages: ["pdf-parse", "pdfjs-dist", "@react-pdf/renderer"],
  async rewrites() {
    return [
      {
        source: "/ingest/static/:path*",
        destination: `${posthogAssetsHost}/static/:path*`,
      },
      {
        source: "/ingest/array/:path*",
        destination: `${posthogAssetsHost}/array/:path*`,
      },
      {
        source: "/ingest/:path*",
        destination: `${posthogHost}/:path*`,
      },
    ];
  },
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
