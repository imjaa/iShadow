import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import multer from "multer";
import type { AppConfig } from "./config";
import { HttpError } from "./http-error";
import { mediaRouter } from "./modules/media/media.routes";
import { recordingsRouter } from "./modules/recordings/recordings.routes";
import { JsonSceneRepository } from "./modules/scenes/json-scene.repository";
import type { SceneRepository } from "./modules/scenes/scene.repository";
import { scenesRouter } from "./modules/scenes/scenes.routes";
import { ScenesService } from "./modules/scenes/scenes.service";

export interface AppDeps {
  sceneRepository?: SceneRepository;
}

/** Composition root: wires modules together. Each module only exposes a router + service. */
export function createApp(config: AppConfig, deps: AppDeps = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", true);

  const allowAll = config.CORS_ORIGINS.includes("*");
  app.use(
    cors({
      origin: allowAll ? true : config.CORS_ORIGINS,
      exposedHeaders: ["Content-Length", "Content-Range", "Accept-Ranges", "Content-Disposition"],
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  // --- modules ---
  const sceneRepo = deps.sceneRepository ?? new JsonSceneRepository(config.SEED_FILE);
  const scenes = new ScenesService(sceneRepo, `${config.publicBaseUrl}${config.mediaPrefix}`);

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });
  app.use("/scenes", scenesRouter(scenes));
  app.use(config.mediaPrefix, mediaRouter(config.scenesDir));
  app.use(
    "/recordings",
    recordingsRouter({ ffmpegPath: config.FFMPEG_PATH, maxUploadMb: config.MAX_UPLOAD_MB }),
  );

  app.use((_req, _res) => {
    throw new HttpError(404, "NOT_FOUND", "Route not found");
  });

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
      return;
    }
    if (err instanceof multer.MulterError) {
      const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      res.status(status).json({ error: { code: err.code, message: err.message } });
      return;
    }
    console.error(err);
    res.status(500).json({ error: { code: "INTERNAL", message: "Internal server error" } });
  };
  app.use(errorHandler);

  return app;
}
