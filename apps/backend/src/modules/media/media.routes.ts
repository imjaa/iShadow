import express, { type Router } from "express";

/**
 * Static scene media (video, poster, .vtt) from storage/scenes/<slug>/.
 * serve-static supports HTTP Range (206 Partial Content), so video seeking works.
 * CORS headers come from the app-level middleware, which keeps <video crossorigin>
 * usable on <canvas> and in the Web Audio API.
 */
export function mediaRouter(scenesDir: string): Router {
  return express.static(scenesDir, {
    acceptRanges: true,
    dotfiles: "deny",
    index: false,
    fallthrough: true,
    maxAge: "1h",
    setHeaders(res, filePath) {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      if (filePath.endsWith(".vtt")) {
        res.setHeader("Content-Type", "text/vtt; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache"); // subtitles get edited often
      }
    },
  }) as unknown as Router;
}
