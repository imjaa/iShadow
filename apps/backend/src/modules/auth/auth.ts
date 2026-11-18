import { type Auth, createAuth } from "@shadowspeak/auth/server";
import type { PrismaClient } from "@shadowspeak/db";
import { fromNodeHeaders } from "better-auth/node";
import type { AppConfig } from "../../config";
import type { Mailer } from "../mail/mailer";
import { emails } from "../mail/templates/emails";
import type { AuthContext, SessionLoader } from "./guards";

export function buildAuth(deps: {
  config: AppConfig;
  prisma: PrismaClient;
  mailer: Mailer;
  onGuestLinked: (input: { guestUserId: string; userId: string }) => Promise<void>;
}): Auth {
  const { config, prisma, mailer } = deps;
  return createAuth({
    prisma,
    secret: config.BETTER_AUTH_SECRET,
    baseURL: config.authUrl,
    webUrl: config.webUrl,
    extraTrustedOrigins: config.TRUSTED_ORIGINS,
    production: config.production,
    emailPassword: config.EMAIL_PASSWORD_AUTH,
    google: config.google,
    rateLimitStorage: config.RATE_LIMIT_STORAGE,
    rateLimitEnabled: config.RATE_LIMIT_ENABLED,
    sendVerificationEmail: async ({ user, url }) => mailer.send(await emails.verify(user.email, user.name, url)),
    sendResetPasswordEmail: async ({ user, url }) => mailer.send(await emails.resetPassword(user.email, user.name, url)),
    onGuestLinked: deps.onGuestLinked,
  });
}

/**
 * Session lookup for API guards. The cookie cache is skipped so a revoked session
 * ("sign out of all devices") or a deleted account stops working immediately.
 */
export function sessionLoader(auth: Auth): SessionLoader {
  return async (headers) => {
    const s = await auth.api.getSession({ headers: fromNodeHeaders(headers), query: { disableCookieCache: true } });
    return (s as AuthContext | null) ?? null;
  };
}
