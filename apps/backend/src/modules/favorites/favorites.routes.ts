import type { PrismaClient } from "@shadowspeak/db";
import { type FavoriteDto, SceneIdParamSchema } from "@shadowspeak/shared/api";
import { Router } from "express";
import { params } from "../../lib/validate";
import { authOf, type Guards } from "../auth/guards";
import type { ScenesService } from "../scenes/scenes.service";

/** Mounted at /api/favorites. Real accounts only (guests are asked to sign up). */
export function favoritesRouter(deps: { prisma: PrismaClient; scenes: ScenesService; guards: Guards }): Router {
  const { prisma, scenes, guards } = deps;
  const router = Router();
  router.use(guards.requireAuth());

  router.get("/", async (req, res) => {
    const rows = await prisma.favorite.findMany({ where: { userId: authOf(req).user.id }, orderBy: { createdAt: "desc" } });
    res.json(rows.map((f): FavoriteDto => ({ sceneId: f.sceneId, createdAt: f.createdAt.toISOString() })));
  });

  // Idempotent: PUT adds, DELETE removes.
  router.put("/:sceneId", async (req, res) => {
    const { sceneId } = params(req, SceneIdParamSchema);
    await scenes.requirePublished(sceneId);
    const userId = authOf(req).user.id;
    const f = await prisma.favorite.upsert({ where: { userId_sceneId: { userId, sceneId } }, create: { userId, sceneId }, update: {} });
    res.json({ sceneId: f.sceneId, createdAt: f.createdAt.toISOString() } satisfies FavoriteDto);
  });

  router.delete("/:sceneId", async (req, res) => {
    const { sceneId } = params(req, SceneIdParamSchema);
    await prisma.favorite.deleteMany({ where: { userId: authOf(req).user.id, sceneId } });
    res.status(204).end();
  });

  return router;
}
