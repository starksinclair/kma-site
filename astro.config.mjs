import { defineConfig } from "astro/config";
import vercel from "@astrojs/vercel/serverless";

export default defineConfig({
  // Canonical origin. The apex 308-redirects here, and the CMS sign-in
  // popup must land on this exact origin or the editor ignores its
  // handshake — see public/admin/config.yml.
  site: "https://www.growwithkma.com",
  output: "hybrid",
  adapter: vercel({
    webAnalytics: {
      enabled: true,
    },
  }),
});
