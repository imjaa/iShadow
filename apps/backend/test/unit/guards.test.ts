import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "../../src/lib/http-error";
import { type AuthContext, authOf, createGuards, hasRole } from "../../src/modules/auth/guards";

const ctx = (user: Partial<AuthContext["user"]> = {}): AuthContext => ({
  user: { id: "u1", email: "a@b.c", name: "A", emailVerified: true, role: "user", isAnonymous: false, banned: false, ...user },
  session: { id: "s1", userId: "u1", expiresAt: new Date(Date.now() + 60_000) },
});

/** A tiny app: one route behind the given guard, plus the real error format. */
function appWith(session: AuthContext | null, pick: (g: ReturnType<typeof createGuards>) => express.RequestHandler) {
  const loader = vi.fn(async () => session);
  const guards = createGuards(loader);
  const app = express();
  app.get("/x", pick(guards), (req, res) => {
    res.json({ user: req.auth?.user.id ?? null });
  });
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const e = err as HttpError;
    res.status(e.status ?? 500).json({ error: { code: e.code, message: e.message } });
  });
  return { app, loader };
}

describe("requireAuth", () => {
  it("401 when signed out", async () => {
    const { app } = appWith(null, (g) => g.requireAuth());
    const r = await request(app).get("/x");
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe("UNAUTHORIZED");
  });

  it("passes a signed-in user and attaches req.auth", async () => {
    const { app } = appWith(ctx(), (g) => g.requireAuth());
    const r = await request(app).get("/x");
    expect(r.status).toBe(200);
    expect(r.body.user).toBe("u1");
  });

  it("rejects guests unless allowGuest", async () => {
    const guest = ctx({ isAnonymous: true });
    expect((await request(appWith(guest, (g) => g.requireAuth()).app).get("/x")).body.error.code).toBe("ACCOUNT_REQUIRED");
    expect((await request(appWith(guest, (g) => g.requireAuth({ allowGuest: true })).app).get("/x")).status).toBe(200);
  });

  it("rejects banned users", async () => {
    const r = await request(appWith(ctx({ banned: true }), (g) => g.requireAuth()).app).get("/x");
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("BANNED");
  });

  it("looks the session up once per request", async () => {
    const loader = vi.fn(async () => ctx());
    const guards = createGuards(loader);
    const app = express();
    app.get("/x", guards.requireAuth(), guards.requireVerified, guards.requireRole("user"), (_req, res) => {
      res.json({ ok: true });
    });
    expect((await request(app).get("/x")).status).toBe(200);
    expect(loader).toHaveBeenCalledTimes(1);
  });
});

describe("requireVerified", () => {
  it("403 EMAIL_NOT_VERIFIED for unverified users", async () => {
    const r = await request(appWith(ctx({ emailVerified: false }), (g) => g.requireVerified).app).get("/x");
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("EMAIL_NOT_VERIFIED");
  });

  it("passes verified users", async () => {
    expect((await request(appWith(ctx(), (g) => g.requireVerified).app).get("/x")).status).toBe(200);
  });

  it("401 before 403 when signed out", async () => {
    expect((await request(appWith(null, (g) => g.requireVerified).app).get("/x")).status).toBe(401);
  });
});

describe("requireRole", () => {
  it("403 for users without the role", async () => {
    const r = await request(appWith(ctx(), (g) => g.requireRole("admin")).app).get("/x");
    expect(r.status).toBe(403);
    expect(r.body.error.code).toBe("FORBIDDEN");
  });

  it("passes admins, including comma-separated role lists", async () => {
    expect((await request(appWith(ctx({ role: "admin" }), (g) => g.requireRole("admin")).app).get("/x")).status).toBe(200);
    expect((await request(appWith(ctx({ role: "user, admin" }), (g) => g.requireRole("admin")).app).get("/x")).status).toBe(200);
  });

  it("never lets a guest act as admin", async () => {
    const r = await request(appWith(ctx({ role: "admin", isAnonymous: true }), (g) => g.requireRole("admin")).app).get("/x");
    expect(r.status).toBe(403);
  });
});

describe("helpers", () => {
  it("hasRole defaults to user", () => {
    expect(hasRole({ ...ctx().user, role: null }, "user")).toBe(true);
    expect(hasRole({ ...ctx().user, role: null }, "admin")).toBe(false);
  });

  it("authOf throws 401 without a session", () => {
    expect(() => authOf({ auth: null } as express.Request)).toThrow(HttpError);
  });

  it("optionalAuth never rejects", async () => {
    const r = await request(appWith(null, (g) => g.optionalAuth).app).get("/x");
    expect(r.status).toBe(200);
    expect(r.body.user).toBeNull();
  });
});
