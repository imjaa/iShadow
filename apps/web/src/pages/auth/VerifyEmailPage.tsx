import { CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form";
import { useAuth } from "@/hooks/useAuth";
import { authClient, authErrorMessage, refreshSession, safeNext } from "@/lib/auth";
import { cn } from "@/lib/utils";

/**
 * Three states:
 *  ?sent=1      right after sign-up: "check your inbox" + resend
 *  ?verified=1  the email link landed here: success
 *  ?error=…     the link was invalid or expired: resend
 */
export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const { user, needsOnboarding } = useAuth();
  const verified = params.get("verified") === "1" && !params.get("error");
  const linkError = params.get("error");
  const email = user?.email ?? params.get("email") ?? "";
  const continueTo = needsOnboarding ? `/onboarding?next=${encodeURIComponent(next)}` : next;

  useEffect(() => {
    if (verified) void refreshSession(); // pick up emailVerified = true
  }, [verified]);

  if (verified) {
    return (
      <AuthLayout title="Email confirmed" subtitle="You're all set: recordings can now be saved to your library.">
        <div className="flex flex-col items-center gap-5 text-center">
          <CheckCircle2 className="size-14 text-emerald-400" />
          <Link to={continueTo} className={cn(buttonVariants({ size: "lg" }), "w-full rounded-lg")}>
            Continue
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={linkError ? "Link expired" : "Check your inbox"}
      subtitle={
        linkError ? (
          "That confirmation link is invalid or has expired. Send a new one below."
        ) : (
          <>
            We sent a confirmation link to <span className="font-medium text-steel-100">{email || "your email"}</span>. You can keep practicing while you wait;
            confirming is only needed to save recordings.
          </>
        )
      }
    >
      <div className="space-y-4">
        {!linkError && <MailCheck className="mx-auto size-12 text-ember-400" />}
        <ResendButton email={email} next={next} />
        <Link to={user ? continueTo : "/sign-in"} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full rounded-lg")}>
          {user ? "Continue" : "Back to sign in"}
        </Link>
      </div>
    </AuthLayout>
  );
}

export function ResendButton({ email, next = "/scenes", className }: { email: string; next?: string; className?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  if (!email) return null;

  const resend = async () => {
    setState("sending");
    setError(null);
    const { error: err } = await authClient.sendVerificationEmail({ email, callbackURL: `/verify-email?verified=1&next=${encodeURIComponent(next)}` });
    if (err) {
      setError(authErrorMessage(err));
      setState("idle");
    } else setState("sent");
  };

  return (
    <div className={cn("space-y-3", className)}>
      {state === "sent" && <FormAlert kind="success">New link sent. Check your inbox (and spam folder).</FormAlert>}
      {error && <FormAlert>{error}</FormAlert>}
      <Button size="lg" className="w-full rounded-lg" onClick={resend} disabled={state === "sending"}>
        {state === "sending" && <Loader2 className="animate-spin" />} Resend confirmation email
      </Button>
    </div>
  );
}
