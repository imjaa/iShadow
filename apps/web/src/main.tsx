import "@fontsource-variable/inter";
import "@fontsource/bebas-neue";
import "./index.css";
import { MotionConfig } from "framer-motion";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App";

/**
 * Ensures browser tab icons (SVG and PNG) are explicitly attached with cache-busting
 * so browsers (Chrome on Linux, Safari, Firefox) immediately refresh the tab icon.
 */
function attachTabIcons() {
  const v = "2";
  const icons = [
    { rel: "icon", type: "image/svg+xml", href: `/favicon.svg?v=${v}` },
    { rel: "icon", type: "image/png", sizes: "32x32", href: `/favicon-32x32.png?v=${v}` },
    { rel: "icon", type: "image/png", sizes: "16x16", href: `/favicon-16x16.png?v=${v}` },
    { rel: "shortcut icon", type: "image/x-icon", href: `/favicon.ico?v=${v}` },
    { rel: "apple-touch-icon", sizes: "180x180", href: `/apple-touch-icon.png?v=${v}` },
  ];
  icons.forEach(({ rel, type, sizes, href }) => {
    const sel = sizes ? `link[rel="${rel}"][sizes="${sizes}"]` : `link[rel="${rel}"]`;
    let el = document.querySelector(sel) as HTMLLinkElement | null;
    if (!el) {
      el = document.createElement("link");
      el.rel = rel;
      if (type) el.type = type;
      if (sizes) el.sizes = sizes;
      document.head.appendChild(el);
    }
    el.href = href;
  });
}
attachTabIcons();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      {/* Framer Motion follows the OS "reduce motion" setting (CSS keyframes are handled in index.css). */}
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </BrowserRouter>
  </StrictMode>,
);
