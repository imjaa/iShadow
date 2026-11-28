import type { PrismaClient } from "@ishadow/db";
import { CreateSuggestionSchema } from "@ishadow/shared/api";
import { Router } from "express";
import { createRateLimiter } from "../../lib/rate-limit";
import { body } from "../../lib/validate";
import type { Guards } from "../auth/guards";

/**
 * Mounted at /api/suggestions. Anyone may suggest a scene (signed in or not);
 * a small per-user/IP limit keeps the table free of floods.
 */
export function suggestionsRouter(deps: { prisma: PrismaClient; guards: Guards }): Router {
  const { prisma, guards } = deps;
  const router = Router();
  const limit = createRateLimiter({ max: 10, windowMs: 60 * 60 * 1000, message: "Thanks! That's plenty of suggestions for now. Try again later." });

  router.post("/", guards.optionalAuth, async (req, res) => {
    const { text } = body(req, CreateSuggestionSchema);
    const userId = req.auth?.user.id ?? null;
    limit(req);

    const row = await prisma.sceneSuggestion.create({ data: { text, userId }, select: { id: true } });
    res.status(201).json(row);
  });

  return router;
}
