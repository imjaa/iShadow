import { useAuth } from "@/hooks/useAuth";
import { signInPath } from "@/lib/auth";
import { SCENES_PATH } from "@/lib/routes";

/**
 * Where a "Get started" button should go, based on the Better Auth session:
 * - signed in (real account) → the scene library
 * - signed in but onboarding unfinished → onboarding, then the library
 * - signed out or a guest session → sign in, then the library
 *
 * While the session is still loading this returns the sign-in path: the sign-in
 * page forwards already-signed-in users straight to `next`, so nobody gets stuck.
 */
export function useStartPath(next: string = SCENES_PATH) {
  const { isPending, isSignedIn, needsOnboarding } = useAuth();
  if (isPending || !isSignedIn) return signInPath(next);
  if (needsOnboarding) return `/onboarding?next=${encodeURIComponent(next)}`;
  return next;
}
