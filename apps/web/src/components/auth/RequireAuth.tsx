import { Loader2 } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { Navigate, useLocation, useParams } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { isSigningOut, signInPath } from "@/lib/auth";
import { DEMO_SLUG } from "@/lib/routes";

export function FullPageSpinner() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-label="Loading">
      <Loader2 className="size-7 animate-spin text-steel-400" />
    </div>
  );
}

/**
 * Client-side route gate: redirects to sign-in (and back here afterwards), then to
 * onboarding if the profile isn't set up. The backend enforces the same rules on every
 * API call, so this is about UX, not security.
 */
export function RequireAuth({ children, skipOnboarding = false }: { children: ReactNode; skipOnboarding?: boolean }) {
  const { isPending, isSignedIn, needsOnboarding } = useAuth();
  const location = useLocation();
  const here = `${location.pathname}${location.search}`;

  if (isPending) return <FullPageSpinner />;
  // Signing out: this is the old page fading out on the way to the landing page ("/"), so
  // don't bounce to sign-in. Any page opened afterwards still redirects as usual.
  if (!isSignedIn && isSigningOut() && window.location.pathname === "/") return null;
  if (!isSignedIn) return <Navigate to={signInPath(here)} replace />;
  if (needsOnboarding && !skipOnboarding) return <Navigate to={`/onboarding?next=${encodeURIComponent(here)}`} replace />;
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isPending, isAdmin } = useAuth();
  if (isPending) return <FullPageSpinner />;
  return (
    <RequireAuth>
      {isAdmin ? (
        children
      ) : (
        <div className="grid min-h-dvh place-items-center px-6 text-center">
          <div>
            <p className="font-display text-4xl tracking-display text-steel-50">Admins only</p>
            <p className="mt-2 text-steel-400">Your account doesn't have access to this page.</p>
          </div>
        </div>
      )}
    </RequireAuth>
  );
}

/**
 * For sign-in/sign-up pages: if you were already signed in when the page opened, go where
 * you were heading. Decided once: signing in/up on the page itself must not trigger it
 * (the form navigates on its own, e.g. sign-up → "check your inbox").
 */
export function RedirectIfSignedIn({ to, children }: { to: string; children: ReactNode }) {
  const { isPending, isSignedIn, needsOnboarding } = useAuth();
  const decided = useRef<"redirect" | "stay" | null>(null);
  if (!isPending && decided.current === null) decided.current = isSignedIn ? "redirect" : "stay";

  if (decided.current === null) return <FullPageSpinner />;
  if (decided.current === "redirect") return <Navigate to={needsOnboarding ? `/onboarding?next=${encodeURIComponent(to)}` : to} replace />;
  return <>{children}</>;
}

/** Scene route: the demo scene is open to everyone; any other scene needs an account. */
export function RequireAuthUnlessDemo({ children }: { children: ReactNode }) {
  const { slug } = useParams();
  if (slug === DEMO_SLUG) return <>{children}</>;
  return <RequireAuth>{children}</RequireAuth>;
}
