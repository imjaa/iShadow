import { CreateRecordingSchema, IdParamSchema } from "@shadowspeak/shared/api";
import { Router } from "express";
import { body, params } from "../../lib/validate";
import { authOf, type Guards } from "../auth/guards";
import type { RecordingsService } from "./recordings.service";

/**
 * Mounted at /api/recordings (after the guest convert routes).
 * Uploading needs a verified email; reading and deleting your own recordings needs an account.
 */
export function recordingsRouter(service: RecordingsService, guards: Guards): Router {
  const router = Router();
  const account = guards.requireAuth();

  router.post("/", guards.requireVerified, async (req, res) => {
    res.status(201).json(await service.create(authOf(req).user.id, body(req, CreateRecordingSchema)));
  });

  router.post("/:id/complete", guards.requireVerified, async (req, res) => {
    res.json(await service.complete(authOf(req).user.id, params(req, IdParamSchema).id));
  });

  router.get("/", account, async (req, res) => {
    res.json(await service.list(authOf(req).user.id));
  });

  router.get("/:id", account, async (req, res) => {
    res.json(await service.get(authOf(req).user.id, params(req, IdParamSchema).id));
  });

  router.get("/:id/download", account, async (req, res) => {
    res.json(await service.downloadUrl(authOf(req).user.id, params(req, IdParamSchema).id));
  });

  router.delete("/:id", account, async (req, res) => {
    await service.remove(authOf(req).user.id, params(req, IdParamSchema).id);
    res.status(204).end();
  });

  return router;
}
