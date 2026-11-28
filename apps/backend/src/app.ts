import { Prisma } from "@ishadow/db";
import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import multer from "multer";
import type { AppContext } from "./context";
import { HttpError } from "./lib/http-error";
import { favoritesRouter } from "./modules/favorites/favorites.routes";
import { suggestionsRouter } from "./modules/suggestions/suggestions.routes";
import { sceneFeedbackRouter } from "./modules/feedback/feedback.routes";
import { progressRouter } from "./modules/progress/progress.routes";
import { convertRouter } from "./modules/recordings/convert.routes";
import { recordingsRouter } from "./modules/recordings/recordings.routes";
import { adminScenesRouter, scenesRouter } from "./modules/scenes/scenes.routes";
import { usersRouter } from "./modules/users/users.routes";

/**
 * Composition root. Everything lives under /api: the web app proxies /api/* to this
 * server, so auth cookies are first-party on the web origin.
 */
export function createApp(ctx: AppContext) {
  const { config, guards } = ctx;
  const app = express();
  app.disable("x-powered-by");
  // One proxy hop (the web dev server / reverse proxy / load balancer) in front of us.
  app.set("trust proxy", 1);

  // Only direct callers need CORS (the web goes through its same-origin proxy; native apps don't use CORS).
  app.use(
    "/api",
    cors({
      origin: [config.webUrl, ...config.CORS_ORIGINS],
      credentials: true,
      exposedHeaders: ["Content-Length", "Content-Disposition"],
    }),
  );

  // Better Auth must see the raw body: mount it BEFORE express.json().
  app.all("/api/auth/*splat", toNodeHandler(ctx.auth));

  app.use(express.json({ limit: "1mb" }));

  app.get(["/health", "/api/health"], (_req, res) => {
    res.json({ ok: true });
  });

  // Public client config (what the sign-in screen can offer).
  app.get("/api/config", (_req, res) => {
    res.json({ googleEnabled: !!config.google, emailPasswordEnabled: config.EMAIL_PASSWORD_AUTH, maxUploadMb: config.MAX_UPLOAD_MB });
  });

  app.use("/api/scenes", scenesRouter(ctx.scenes));
  app.use("/api/scenes", sceneFeedbackRouter({ prisma: ctx.prisma, scenes: ctx.scenes, guards })); // POST /:sceneId/feedback
  app.use("/api/admin/scenes", adminScenesRouter(ctx.scenes, guards));
  app.use("/api", progressRouter(ctx.progress, guards)); // /progress/*, /me/stats
  app.use("/api/me", usersRouter({ prisma: ctx.prisma, storage: ctx.storage, guards, production: config.production }));
  app.use("/api/favorites", favoritesRouter({ prisma: ctx.prisma, scenes: ctx.scenes, guards }));
  app.use("/api/suggestions", suggestionsRouter({ prisma: ctx.prisma, guards }));
  // Guest-friendly local conversion (download without an account) comes before /:id routes.
  app.use("/api/recordings", convertRouter({ ffmpegPath: config.FFMPEG_PATH, maxUploadMb: config.MAX_UPLOAD_MB }));
  app.use("/api/recordings", recordingsRouter(ctx.recordings, guards));

  app.use((_req, _res) => {
    throw new HttpError(404, "NOT_FOUND", "Route not found");
  });

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    const send = (status: number, code: string, message: string, details?: unknown) =>
      res.status(status).json({ error: { code, message, ...(details === undefined ? {} : { details }) } });

    if (err instanceof HttpError) return send(err.status, err.code, err.message, err.details);
    if (err instanceof multer.MulterError) return send(err.code === "LIMIT_FILE_SIZE" ? 413 : 400, err.code, err.message);
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") return send(409, "CONFLICT", "That already exists");
      if (err.code === "P2025") return send(404, "NOT_FOUND", "Not found");
    }
    // body-parser errors (bad JSON, too large) carry a status
    const status = (err as { status?: number }).status;
    if (status && status >= 400 && status < 500) {
      return send(status, status === 413 ? "TOO_LARGE" : "BAD_REQUEST", (err as Error).message);
    }
    console.error(err);
    return send(500, "INTERNAL", "Internal server error");
  };
  app.use(errorHandler);

  return app;
}
