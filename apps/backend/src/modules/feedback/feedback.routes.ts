import type { PrismaClient } from "@ishadow/db";
import { CreateSceneFeedbackSchema, SceneIdParamSchema } from "@ishadow/shared/api";
import { Router } from "express";
import { createRateLimiter } from "../../lib/rate-limit";
import { body, params } from "../../lib/validate";
import type { Guards } from "../auth/guards";
import type { ScenesService } from "../scenes/scenes.service";

/**
 * Mounted at /api/scenes: POST /:sceneId/feedback. Anyone may rate a scene they
 * practiced; the user is recorded when signed in (guests included), else null.
 */
export function sceneFeedbackRouter(deps: { prisma: PrismaClient; scenes: ScenesService; guards: Guards }): Router {
  const { prisma, scenes, guards } = deps;
  const router = Router();
  const limit = createRateLimiter({ max: 30, windowMs: 60 * 60 * 1000, message: "Thanks! That's plenty of feedback for now." });

  router.post("/:sceneId/feedback", guards.optionalAuth, async (req, res) => {
    const { sceneId } = params(req, SceneIdParamSchema);
    const { rating, reason } = body(req, CreateSceneFeedbackSchema);
    limit(req);
    await scenes.requirePublished(sceneId);
    const row = await prisma.sceneFeedback.create({
      data: { sceneId, rating, reason: reason ?? null, userId: req.auth?.user.id ?? null },
      select: { id: true },
    });
    res.status(201).json(row);
  });

  return router;
}
