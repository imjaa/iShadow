import sitemap from "@astrojs/sitemap";
import tailwind from "@astrojs/tailwind";
import { defineConfig } from "astro/config";

// Public URL of the landing page (used for canonical/OG/sitemap). Set SITE_URL in production.
const site = process.env.SITE_URL ?? "http://localhost:4321";

export default defineConfig({
  site,
  output: "static",
  integrations: [tailwind({ applyBaseStyles: false }), sitemap()],
  server: { port: 4321, host: true },
  build: { inlineStylesheets: "auto" },
});
