import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router";
import { z } from "zod";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthMethods } from "@/components/auth/AuthMethods";
import { RedirectIfSignedIn } from "@/components/auth/RequireAuth";
import { Button } from "@/components/ui/button";
import { FormAlert, TextField } from "@/components/ui/form";
import { authClient, authErrorMessage, safeNext } from "@/lib/auth";

const Schema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});
type Values = z.infer<typeof Schema>;

export function SignInPage() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  return (
    <RedirectIfSignedIn to={next}>
      <SignInForm next={next} googleError={params.get("error") === "google"} />
    </RedirectIfSignedIn>
  );
}

function SignInForm({ next, googleError }: { next: string; googleError: boolean }) {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(
    googleError ? "Google sign-in didn't complete. Try again." : null,
  );
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(Schema) });

  const onSubmit = handleSubmit(async ({ email, password }) => {
    setError(null);
    const { data, error: err } = await authClient.signIn.email({
      email,
      password,
      rememberMe: true,
    });
    if (err) {
      setError(err.status === 401 ? "Wrong email or password." : authErrorMessage(err));
      return;
    }
    const onboarded = (data?.user as { onboardingCompleted?: boolean } | undefined)
      ?.onboardingCompleted;
    navigate(onboarded === false ? `/onboarding?next=${encodeURIComponent(next)}` : next, {
      replace: true,
    });
  });

  const withNext = (path: string) =>
    next !== "/scenes" ? `${path}?next=${encodeURIComponent(next)}` : path;

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to save your progress, favorites and duets."
      footer={
        <>
          New to ShadowSpeak?{" "}
          <Link
            to={withNext("/sign-up")}
            className="font-medium text-ember-400 hover:text-ember-300"
          >
            Create an account
          </Link>
        </>
      }
    >
      {error && googleError && <FormAlert>{error}</FormAlert>}
      <AuthMethods next={next} googleLabel="Continue with Google">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {error && !googleError && <FormAlert>{error}</FormAlert>}
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            autoFocus
            error={errors.email?.message}
            {...register("email")}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
            action={
              <Link to="/forgot-password" className="text-xs text-steel-400 hover:text-ember-400">
                Forgot password?
              </Link>
            }
            {...register("password")}
          />
          <Button type="submit" size="lg" className="w-full rounded-lg" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />} Sign in
          </Button>
        </form>
      </AuthMethods>
    </AuthLayout>
  );
}
