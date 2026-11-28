import { createWebAuthClient, type SessionUser } from "@ishadow/auth/client";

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

/** Set while signing out, so background work doesn't start a new guest session meanwhile. */
let signingOut = false;
export const isSigningOut = () => signingOut;

/** Per-account conveniences kept in this browser; cleared on sign-out (UI prefs like the sidebar stay). */
const ACCOUNT_KEYS = ["ishadow:last-scene", "ishadow:suggest-dismissed"];

/**
 * Sign out fully: end the session on the server, drop the cached session
 * and this browser's per-account data, and perform a clean hard reset to the landing page.
 * `navigate` is preserved as an optional fallback for non-browser environments.
 */
export async function signOutToLanding(navigate?: (to: string, opts?: { replace?: boolean }) => void) {
  signingOut = true;

  try {
    await Promise.race([
      authClient.signOut(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Sign-out timeout")), 3000)),
    ]);
  } catch {
    /* already signed out, timed out, or offline: still clear everything locally */
  }

  // Clear in-memory session atom immediately so useSession() and useAuth() subscribers see signed out
  try {
    const sessionAtom = authClient.$store?.atoms?.session;
    if (sessionAtom) {
      sessionAtom.set({
        data: null,
        error: null,
        isPending: false,
        isRefetching: false,
        refetch: sessionAtom.get?.()?.refetch ?? (() => Promise.resolve()),
      });
    }
  } catch {
    /* storage blocked */
  }

  for (const key of ACCOUNT_KEYS) {
    try {
      localStorage.removeItem(key);
      window.dispatchEvent(new Event(key)); // hooks listening for these keys refresh
    } catch {
      /* storage blocked */
    }
  }
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith("ishadow:")) sessionStorage.removeItem(key);
    }
  } catch {
    /* storage blocked */
  }

  try {
    authClient.$store?.notify?.("$sessionSignal");
  } catch {
    /* ignore */
  }

  // Hard reload to landing page: completely wipes all in-memory React state, module caches, and in-flight requests
  if (typeof window !== "undefined") {
    window.location.replace("/");
  } else if (navigate) {
    navigate("/", { replace: true });
  }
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
