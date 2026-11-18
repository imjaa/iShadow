import type { IncomingHttpHeaders } from "node:http";
import type { NextFunction, Request, RequestHandler, Response } from "express";
import { HttpError } from "../../lib/http-error";

/** The parts of a Better Auth session the API relies on. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  role?: string | null;
  banned?: boolean | null;
  isAnonymous?: boolean | null;
}
export interface AuthContext {
  user: AuthUser;
  session: { id: string; userId: string; expiresAt: Date };
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Set by the auth guards: the session, or null when signed out. Undefined until looked up. */
      auth?: AuthContext | null;
    }
  }
}

/** Looks up the session for a request's headers (cookie or Expo auth header). */
export type SessionLoader = (headers: IncomingHttpHeaders) => Promise<AuthContext | null>;

export interface RequireAuthOptions {
  /** Also accept guest (anonymous plugin) sessions. Guests can practice and save progress, nothing else. */
  allowGuest?: boolean;
}

export function hasRole(user: AuthUser, role: string) {
  // The admin plugin stores multiple roles as a comma-separated string.
  return (user.role ?? "user").split(",").map((r) => r.trim()).includes(role);
}

export function createGuards(loadSession: SessionLoader) {
  async function load(req: Request): Promise<AuthContext | null> {
    if (req.auth === undefined) req.auth = await loadSession(req.headers);
    return req.auth;
  }

  function check(ctx: AuthContext | null, o: RequireAuthOptions): AuthContext {
    if (!ctx) throw new HttpError(401, "UNAUTHORIZED", "Sign in to continue");
    if (ctx.user.banned) throw new HttpError(403, "BANNED", "This account is suspended");
    if (ctx.user.isAnonymous && !o.allowGuest) throw new HttpError(403, "ACCOUNT_REQUIRED", "Create a free account to do this");
    return ctx;
  }

  const wrap =
    (fn: (req: Request) => Promise<void>): RequestHandler =>
    (req: Request, _res: Response, next: NextFunction) => {
      fn(req).then(() => next(), next);
    };

  return {
    /** Attaches req.auth if signed in; never rejects. */
    optionalAuth: wrap(async (req) => {
      await load(req);
    }),

    /** 401 when signed out; 403 for guests unless `allowGuest`. */
    requireAuth: (o: RequireAuthOptions = {}) =>
      wrap(async (req) => {
        check(await load(req), o);
      }),

    /** Signed-in, non-guest user with a verified email (needed to upload recordings). */
    requireVerified: wrap(async (req) => {
      const ctx = check(await load(req), {});
      if (!ctx.user.emailVerified) throw new HttpError(403, "EMAIL_NOT_VERIFIED", "Verify your email address first");
    }),

    requireRole: (role: string) =>
      wrap(async (req) => {
        const ctx = check(await load(req), {});
        if (!hasRole(ctx.user, role)) throw new HttpError(403, "FORBIDDEN", "You don't have access to this");
      }),
  };
}

export type Guards = ReturnType<typeof createGuards>;

/** The signed-in user. Use only behind a guard. */
export function authOf(req: Request): AuthContext {
  if (!req.auth) throw new HttpError(401, "UNAUTHORIZED", "Sign in to continue");
  return req.auth;
}
