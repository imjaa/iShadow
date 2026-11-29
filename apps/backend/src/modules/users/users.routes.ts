import { randomBytes } from "node:crypto";
import { type PrismaClient, Prisma, type User } from "@ishadow/db";
import {
  AVATAR_MAX_BYTES,
  type AvatarUploadResponse,
  AvatarUploadSchema,
  type MeDto,
  OnboardingSchema,
  UpdateMeSchema,
} from "@ishadow/shared/api";
import { Router } from "express";
import type { Response } from "express";
import { HttpError, notFound } from "../../lib/http-error";
import { body } from "../../lib/validate";
import { authOf, type Guards } from "../auth/guards";
import { keys, type Storage } from "../storage/storage";

export function toMe(u: User): MeDto {
  return {
    id: u.id,
    email: u.email,
    emailVerified: u.emailVerified,
    name: u.name,
    username: u.username,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    image: u.image,
    nativeLanguage: u.nativeLanguage,
    englishLevel: u.englishLevel,
    role: (u.role ?? "user").split(",").includes("admin") ? "admin" : "user",
    onboardingCompleted: u.onboardingCompleted ?? false,
    isAnonymous: u.isAnonymous ?? false,
    createdAt: u.createdAt.toISOString(),
  };
}

const AVATAR_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Better Auth cookie names (prod adds the __Secure- prefix). */
const AUTH_COOKIES = ["better-auth.session_token", "better-auth.session_data", "better-auth.dont_remember"];

function clearAuthCookies(res: Response, production: boolean) {
  for (const name of AUTH_COOKIES) {
    res.clearCookie(production ? `__Secure-${name}` : name, { path: "/", httpOnly: true, sameSite: "lax", secure: production });
  }
}

function usernameTaken(err: unknown) {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

/** Mounted at /api/me. */
export function usersRouter(deps: { prisma: PrismaClient; storage: Storage; guards: Guards; production: boolean }): Router {
  const { prisma, storage, guards } = deps;
  const router = Router();

  async function me(id: string) {
    const u = await prisma.user.findUnique({ where: { id } });
    if (!u) throw notFound("User");
    return u;
  }

  async function save(id: string, data: Prisma.UserUpdateInput) {
    try {
      return await prisma.user.update({ where: { id }, data });
    } catch (err) {
      if (usernameTaken(err)) throw new HttpError(409, "USERNAME_TAKEN", "That username is taken");
      throw err;
    }
  }

  // Guests can read their (anonymous) profile; everything that changes it needs an account.
  router.get("/", guards.requireAuth({ allowGuest: true }), async (req, res) => {
    res.json(toMe(await me(authOf(req).user.id)));
  });

  router.patch("/", guards.requireAuth(), async (req, res) => {
    const { id } = authOf(req).user;
    const input = body(req, UpdateMeSchema);
    // Avatars must be our own uploads for this user, never arbitrary URLs.
    if (input.avatarUrl && !input.avatarUrl.startsWith(storage.publicUrl(keys.userAvatars(id)))) {
      throw new HttpError(400, "VALIDATION_ERROR", "avatarUrl must come from POST /api/me/avatar");
    }
    res.json(toMe(await save(id, input)));
  });

  router.post("/onboarding", guards.requireAuth(), async (req, res) => {
    const { id } = authOf(req).user;
    const input = body(req, OnboardingSchema);
    res.json(toMe(await save(id, { ...input, onboardingCompleted: true })));
  });

  router.post("/avatar", guards.requireAuth(), async (req, res) => {
    const { id } = authOf(req).user;
    const { contentType } = body(req, AvatarUploadSchema);
    const key = keys.avatar(id, `${randomBytes(6).toString("hex")}.${AVATAR_EXT[contentType]}`);
    const upload = await storage.createUpload({ key, contentType, maxBytes: AVATAR_MAX_BYTES });
    res.json({ upload, publicUrl: storage.publicUrl(key) } satisfies AvatarUploadResponse);
  });

  /** Deletes the account, everything in the DB (cascade) and the user's files in storage. */
  router.delete("/", guards.requireAuth({ allowGuest: true }), async (req, res) => {
    const { id } = authOf(req).user;
    await Promise.all([storage.deletePrefix(keys.userRecordings(id)), storage.deletePrefix(keys.userAvatars(id))]);
    await prisma.user.delete({ where: { id } });
    clearAuthCookies(res, deps.production);
    res.status(204).end();
  });

  return router;
}
