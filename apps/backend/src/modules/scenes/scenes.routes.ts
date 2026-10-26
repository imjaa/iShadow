import { Router } from "express";
import { HttpError } from "../../http-error";
import type { ScenesService } from "./scenes.service";

export function scenesRouter(service: ScenesService): Router {
  const router = Router();

  router.get("/", async (_req, res) => {
    res.json(await service.list());
  });

  router.get("/:slug", async (req, res) => {
    const scene = await service.getBySlug(req.params.slug);
    if (!scene) throw new HttpError(404, "SCENE_NOT_FOUND", `Scene "${req.params.slug}" not found`);
    res.json(scene);
  });

  return router;
}
