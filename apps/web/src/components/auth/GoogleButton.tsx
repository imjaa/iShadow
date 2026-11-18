import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Divider, FormAlert } from "@/components/ui/form";
import { api } from "@/lib/api";
import { authClient, authErrorMessage } from "@/lib/auth";

let googleEnabled: Promise<boolean> | null = null;
const isGoogleEnabled = () => (googleEnabled ??= api.config().then((c) => c.googleEnabled, () => false));

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

/** "Continue with Google" + an "or" divider; renders nothing when the server has no Google credentials. Comes back to `next`. */
export function GoogleButton({ next, label = "Continue with Google" }: { next: string; label?: string }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void isGoogleEnabled().then((v) => alive && setEnabled(v));
    return () => {
      alive = false;
    };
  }, []);

  if (!enabled) return null;

  const go = async () => {
    setBusy(true);
    setError(null);
    const origin = window.location.origin;
    const { error: err } = await authClient.signIn.social({
      provider: "google",
      callbackURL: `${origin}${next}`,
      newUserCallbackURL: `${origin}/onboarding?next=${encodeURIComponent(next)}`,
      errorCallbackURL: `${origin}/sign-in?error=google`,
    });
    if (err) {
      setError(authErrorMessage(err, "Google sign-in failed"));
      setBusy(false);
    }
    // on success the browser is redirected to Google
  };

  return (
    <div className="space-y-3">
      <Button variant="secondary" className="h-11 w-full rounded-lg bg-white text-[15px] text-void hover:bg-steel-100" onClick={go} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <GoogleLogo />}
        {label}
      </Button>
      {error && <FormAlert>{error}</FormAlert>}
      <Divider>or</Divider>
    </div>
  );
}
