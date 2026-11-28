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
 * Sign out fully: leave the app for the landing page, end the session on the server,
 * drop the cached session and this browser's per-account data.
 * `navigate` comes from react-router's useNavigate().
 */
export async function signOutToLanding(navigate: (to: string, opts?: { replace?: boolean }) => void) {
  signingOut = true;
  // Leave first: app pages unmount (practice saves to the account while it still exists),
  // and nothing gated redirects to sign-in once the session is gone.
  navigate("/", { replace: true });
  try {
    await authClient.signOut();
  } catch {
    /* already signed out or offline: still clear everything locally */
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
    for (const key of Object.keys(sessionStorage)) if (key.startsWith("ishadow:")) sessionStorage.removeItem(key);
  } catch {
    /* storage blocked */
  }
  authClient.$store.notify("$sessionSignal"); // useSession() subscribers see "signed out" now
  // Practice saves still in flight finish within a moment; after that guest mode may start again.
  setTimeout(() => (signingOut = false), 3000);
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
