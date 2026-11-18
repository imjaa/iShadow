/**
 * Extra user columns Better Auth knows about (returned in the session's `user`).
 * `input: false`: clients can't set them on sign-up; the backend's /me + onboarding
 * endpoints own them. `englishLevel` and `nativeLanguage` live only in Prisma and /me.
 *
 * Shared by the server config and the clients (inferAdditionalFields), so the
 * session's user type is the same everywhere.
 */
export const userAdditionalFields = {
  username: { type: "string", required: false, input: false },
  displayName: { type: "string", required: false, input: false },
  avatarUrl: { type: "string", required: false, input: false },
  onboardingCompleted: { type: "boolean", required: false, defaultValue: false, input: false },
} as const;

export const ROLES = ["user", "admin"] as const;
export type Role = (typeof ROLES)[number];

/** Path the backend mounts Better Auth on. Web reaches it through its /api proxy. */
export const AUTH_BASE_PATH = "/api/auth";

/** Mobile deep-link scheme (trusted origin for the Expo client). */
export const APP_SCHEME = "shadowspeak";
