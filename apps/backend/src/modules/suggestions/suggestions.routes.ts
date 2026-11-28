import type { PrismaClient } from "@ishadow/db";
import { CreateSuggestionSchema } from "@ishadow/shared/api";
import { Router } from "express";
import { HttpError } from "../../lib/http-error";
import { body } from "../../lib/validate";
import type { Guards } from "../auth/guards";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 10;

/**
 * Mounted at /api/suggestions. Anyone may suggest a scene (signed in or not);
 * a small per-user/IP limit keeps the table free of floods.
 */
export function suggestionsRouter(deps: { prisma: PrismaClient; guards: Guards }): Router {
  const { prisma, guards } = deps;
  const router = Router();
  const recent = new Map<string, number[]>();

  router.post("/", guards.optionalAuth, async (req, res) => {
    const { text } = body(req, CreateSuggestionSchema);
    const userId = req.auth?.user.id ?? null;

    const key = userId ?? `ip:${req.ip}`;
    const now = Date.now();
    const hits = (recent.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
    if (hits.length >= MAX_PER_WINDOW) throw new HttpError(429, "TOO_MANY_REQUESTS", "Thanks! That's plenty of suggestions for now. Try again later.");
    recent.set(key, [...hits, now]);

    const row = await prisma.sceneSuggestion.create({ data: { text, userId }, select: { id: true } });
    res.status(201).json(row);
  });

  return router;
}
