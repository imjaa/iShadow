import { createWebAuthClient, type SessionUser } from "@shadowspeak/auth/client";

/** Better Auth client. Same-origin (/api/auth via the proxy), so the session cookie is first-party. */
export const authClient = createWebAuthClient();

export type { SessionUser };

/**
 * Only allow redirects back into this app ("/scene/x"), never to another site
 * ("https://evil.com", "//evil.com"), so ?next= can't be used for phishing.
 */
export function safeNext(next: string | null | undefined, fallback = "/scenes"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

/** "/sign-in?next=/scene/abc" */
export function signInPath(next?: string) {
  return next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in";
}

/**
 * Re-read the session from the database. The session cookie caches the user for
 * a few minutes, so call this after changing profile fields (onboarding, verify, …).
 */
export async function refreshSession() {
  await authClient.getSession({ query: { disableCookieCache: true } });
  // Tell useSession() subscribers to refetch.
  authClient.$store.notify("$sessionSignal");
}

/** Better Auth error → message for the UI. */
export function authErrorMessage(error: { message?: string; code?: string; status?: number } | null | undefined, fallback = "Something went wrong") {
  if (!error) return fallback;
  if (error.status === 429) return "Too many attempts. Wait a minute and try again.";
  return error.message || fallback;
}

export function isGuest(user: Pick<SessionUser, "isAnonymous"> | null | undefined) {
  return !!user?.isAnonymous;
}
