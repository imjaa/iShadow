import { CreateSceneSchema, IdParamSchema, SceneMediaUploadSchema, UpdateSceneSchema } from "@shadowspeak/shared/api";
import { Router } from "express";
import { z } from "zod";
import { body, params } from "../../lib/validate";
import type { Guards } from "../auth/guards";
import type { ScenesService } from "./scenes.service";

const SlugParam = z.object({ slug: z.string().min(1).max(80) });

/** Public: published scenes only. */
export function scenesRouter(service: ScenesService): Router {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json(await service.listPublished());
  });

  router.get("/:slug", async (req, res) => {
    res.json(await service.getPublishedBySlug(params(req, SlugParam).slug));
  });

  return router;
}

/** Admin: full CRUD and media uploads. Mounted at /api/admin/scenes. */
export function adminScenesRouter(service: ScenesService, guards: Guards): Router {
  const router = Router();
  router.use(guards.requireRole("admin"));

  router.get("/", async (_req, res) => {
    res.json(await service.listAll());
  });

  router.post("/", async (req, res) => {
    res.status(201).json(await service.create(body(req, CreateSceneSchema)));
  });

  router.patch("/:id", async (req, res) => {
    res.json(await service.update(params(req, IdParamSchema).id, body(req, UpdateSceneSchema)));
  });

  router.delete("/:id", async (req, res) => {
    await service.remove(params(req, IdParamSchema).id);
    res.status(204).end();
  });

  router.post("/:id/media", async (req, res) => {
    res.json(await service.createMediaUpload(params(req, IdParamSchema).id, body(req, SceneMediaUploadSchema)));
  });

  return router;
}
