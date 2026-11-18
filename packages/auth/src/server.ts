import { expo } from "@better-auth/expo";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import { betterAuth } from "better-auth";
import { admin, anonymous } from "better-auth/plugins";
import { APP_SCHEME, AUTH_BASE_PATH, userAdditionalFields } from "./fields";

const DAY = 60 * 60 * 24;

export interface AuthEmailUser {
  id: string;
  email: string;
  name: string;
}

export interface CreateAuthOptions {
  /** The Prisma client from @shadowspeak/db. */
  prisma: Parameters<typeof prismaAdapter>[0];
  secret: string;
  /** Public URL the auth server is reached at (BETTER_AUTH_URL), e.g. https://shadowspeak.app */
  baseURL: string;
  /** Web app origin (WEB_URL). Trusted for CSRF/redirect checks. */
  webUrl: string;
  /** Extra trusted origins (comma-separated env, e.g. a staging site). */
  extraTrustedOrigins?: string[];
  production: boolean;
  /** Email + password sign-up/sign-in (off = Google only). Default on. */
  emailPassword?: boolean;
  google?: { clientId: string; clientSecret: string };
  rateLimitStorage?: "database" | "memory";
  /** Turn the rate limiter on outside production (it's off in dev by default). */
  rateLimitEnabled?: boolean;
  sendVerificationEmail(input: { user: AuthEmailUser; url: string }): Promise<void>;
  sendResetPasswordEmail(input: { user: AuthEmailUser; url: string }): Promise<void>;
  /** Called when a guest (anonymous user) signs up or signs in: move their data to the real account. */
  onGuestLinked(input: { guestUserId: string; userId: string }): Promise<void>;
}

/** Fire-and-forget email send (Better Auth recommends not awaiting, to avoid timing leaks). */
function background(task: Promise<void>, what: string) {
  task.catch((err: unknown) => console.error(`[auth] ${what} failed:`, err));
}

export function createAuth(o: CreateAuthOptions) {
  return betterAuth({
    appName: "ShadowSpeak",
    secret: o.secret,
    baseURL: o.baseURL,
    basePath: AUTH_BASE_PATH,
    database: prismaAdapter(o.prisma, { provider: "postgresql" }),
    trustedOrigins: [
      o.webUrl,
      `${APP_SCHEME}://`,
      ...(o.extraTrustedOrigins ?? []),
      // Expo Go during development
      ...(o.production ? [] : ["exp://", "exp://**"]),
    ],

    emailAndPassword: {
      enabled: o.emailPassword ?? true,
      // Users can sign in unverified; uploading recordings requires a verified email (backend guard).
      requireEmailVerification: false,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => background(o.sendResetPasswordEmail({ user, url }), "reset email"),
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => background(o.sendVerificationEmail({ user, url }), "verification email"),
    },
    socialProviders: o.google ? { google: { clientId: o.google.clientId, clientSecret: o.google.clientSecret } } : {},
    account: {
      // Google sign-in with an email that already has a password account links to it.
      accountLinking: { enabled: true, trustedProviders: ["google"] },
    },

    session: {
      expiresIn: 30 * DAY,
      // Sliding expiry: a session used at least once a day keeps renewing.
      updateAge: DAY,
      // Short cache keeps hot paths off the DB; revoked sessions stop working within 5 minutes.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },
    user: { additionalFields: userAdditionalFields },

    rateLimit: {
      enabled: o.production || o.rateLimitEnabled,
      storage: o.rateLimitStorage ?? "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
        "/send-verification-email": { window: 300, max: 3 },
        "/change-password": { window: 60, max: 5 },
      },
    },

    advanced: {
      useSecureCookies: o.production,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", secure: o.production },
      // Behind the web proxy / load balancer the client IP is in X-Forwarded-For.
      ipAddress: { ipAddressHeaders: ["x-forwarded-for"] },
    },

    plugins: [
      admin({ defaultRole: "user", adminRoles: ["admin"] }),
      anonymous({
        onLinkAccount: async ({ anonymousUser, newUser }) => {
          await o.onGuestLinked({ guestUserId: anonymousUser.user.id, userId: newUser.user.id });
        },
      }),
      expo(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
export type AuthSession = Auth["$Infer"]["Session"];
