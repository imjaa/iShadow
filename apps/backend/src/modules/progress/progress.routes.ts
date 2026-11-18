import { PracticeSessionSchema, SceneIdParamSchema, UpdateProgressSchema } from "@shadowspeak/shared/api";
import { Router } from "express";
import { z } from "zod";
import { body, params, query } from "../../lib/validate";
import { authOf, type Guards } from "../auth/guards";
import type { ProgressService } from "./progress.service";

const StatsQuery = z.object({ tzOffsetMin: z.coerce.number().int().min(-840).max(840).default(0) });

/** Mounted at /api. Guests (anonymous sessions) may save progress; it's merged into their account on sign-up. */
export function progressRouter(service: ProgressService, guards: Guards): Router {
  const router = Router();
  const signedIn = guards.requireAuth({ allowGuest: true });

  router.post("/progress/sessions", signedIn, async (req, res) => {
    res.status(201).json(await service.recordSession(authOf(req).user.id, body(req, PracticeSessionSchema)));
  });

  router.get("/progress/scenes", signedIn, async (req, res) => {
    res.json(await service.list(authOf(req).user.id));
  });

  router.get("/progress/scenes/:sceneId", signedIn, async (req, res) => {
    res.json(await service.get(authOf(req).user.id, params(req, SceneIdParamSchema).sceneId));
  });

  router.put("/progress/scenes/:sceneId", signedIn, async (req, res) => {
    res.json(await service.update(authOf(req).user.id, params(req, SceneIdParamSchema).sceneId, body(req, UpdateProgressSchema)));
  });

  router.get("/me/stats", signedIn, async (req, res) => {
    res.json(await service.stats(authOf(req).user.id, query(req, StatsQuery).tzOffsetMin));
  });

  return router;
}
