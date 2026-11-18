import { authClient } from "@/lib/auth";

/** Session state for the UI. Guests (anonymous sessions) count as signed out for gating. */
export function useAuth() {
  const { data, isPending, refetch } = authClient.useSession();
  const user = data?.user ?? null;
  const isGuest = !!user?.isAnonymous;
  return {
    user,
    session: data?.session ?? null,
    isPending,
    /** A real account (not a guest). */
    isSignedIn: !!user && !isGuest,
    isGuest,
    isAdmin: !!user && (user.role ?? "").split(",").includes("admin"),
    needsOnboarding: !!user && !isGuest && !user.onboardingCompleted,
    refetch,
  };
}
