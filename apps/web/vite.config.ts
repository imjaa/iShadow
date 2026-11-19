import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

/** Public pages, listed in the generated sitemap. */
const PUBLIC_PATHS = ["/", "/scenes", "/privacy", "/terms"];

/**
 * Fills __SITE_URL__ in index.html (canonical / Open Graph need absolute URLs)
 * and emits robots.txt + sitemap.xml at build time.
 */
function siteMeta(siteUrl: string): Plugin {
  return {
    name: "ishadow-site-meta",
    transformIndexHtml: (html) => html.replaceAll("__SITE_URL__", siteUrl),
    generateBundle() {
      const urls = PUBLIC_PATHS.map((p) => `  <url><loc>${siteUrl}${p}</loc></url>`).join("\n");
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
      this.emitFile({ type: "asset", fileName: "robots.txt", source: `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n` });
    },
  };
}

/**
 * Tailwind only reloads its own config file, not the `@ishadow/ui-tokens` preset it
 * imports, so token edits left the dev server with stale classes (500 on index.css).
 * Restart the server when a token file changes.
 */
function restartOnTokenChange(): Plugin {
  const tokensDir = path.resolve(import.meta.dirname, "../../packages/ui-tokens/src");
  return {
    name: "ishadow-restart-on-token-change",
    apply: "serve",
    configureServer(server) {
      server.watcher.add(tokensDir);
      server.watcher.on("change", (file) => {
        if (file.startsWith(tokensDir)) void server.restart();
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname);
  const siteUrl = (env.VITE_SITE_URL || "http://localhost:5173").replace(/\/$/, "");
  // Same-origin /api: the browser talks only to the web origin, so auth cookies are first-party.
  // Production does the same with a reverse proxy (see README).
  const proxy = {
    "/api": { target: env.BACKEND_URL || "http://localhost:4000", changeOrigin: false, xfwd: true },
  };
  return {
    plugins: [react(), siteMeta(siteUrl), restartOnTokenChange()],
    resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
    server: { port: 5173, host: true, proxy },
    preview: { port: 4173, proxy },
    // ffmpeg.wasm ships its own worker; don't let Vite pre-bundle it.
    optimizeDeps: { exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"] },
  };
});
