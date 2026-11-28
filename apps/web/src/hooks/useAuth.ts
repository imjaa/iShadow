import { authClient, isSigningOut } from "@/lib/auth";

/** Session state for the UI. Guests (anonymous sessions) count as signed out for gating. */
export function useAuth() {
  const { data, isPending, refetch } = authClient.useSession();
  const signingOut = isSigningOut();
  const user = signingOut ? null : (data?.user ?? null);
  const session = signingOut ? null : (data?.session ?? null);
  const isGuest = !!user?.isAnonymous;
  return {
    user,
    session,
    isPending: signingOut ? false : isPending,
    /** A real account (not a guest). */
    isSignedIn: !signingOut && !!user && !isGuest,
    isGuest,
    /** Signed out (or guest) once the session is known: everything but the demo scene is locked. */
    isLocked: signingOut || (!isPending && !(!!user && !isGuest)),
    isAdmin: !signingOut && !!user && (user.role ?? "").split(",").includes("admin"),
    needsOnboarding: !signingOut && !!user && !isGuest && !user.onboardingCompleted,
    refetch,
  };
}
