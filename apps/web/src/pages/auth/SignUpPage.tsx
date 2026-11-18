import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordSchema } from "@shadowspeak/shared/api";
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
import { useAuth } from "@/hooks/useAuth";
import { authClient, authErrorMessage, safeNext } from "@/lib/auth";

const Schema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(50),
    email: z.email("Enter a valid email"),
    password: PasswordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });
type Values = z.infer<typeof Schema>;

export function SignUpPage() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  return (
    <RedirectIfSignedIn to={next}>
      <SignUpForm next={next} />
    </RedirectIfSignedIn>
  );
}

function SignUpForm({ next }: { next: string }) {
  const navigate = useNavigate();
  const { isGuest } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(Schema) });

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setError(null);
    const { error: err } = await authClient.signUp.email({
      name,
      email,
      password,
      // Where the link in the verification email lands.
      callbackURL: `/verify-email?verified=1&next=${encodeURIComponent(next)}`,
    });
    if (err) {
      setError(
        err.code === "USER_ALREADY_EXISTS" || err.status === 422
          ? "An account with this email already exists. Sign in instead."
          : authErrorMessage(err),
      );
      return;
    }
    navigate(
      `/verify-email?sent=1&email=${encodeURIComponent(email)}&next=${encodeURIComponent(next)}`,
      { replace: true },
    );
  });

  return (
    <AuthLayout
      title="Create your account"
      subtitle={
        isGuest
          ? "Your practice so far will be saved to your new account."
          : "Free. Save progress across devices, keep favorites and build your duet library."
      }
      footer={
        <>
          Already have an account?{" "}
          <Link
            to={next !== "/scenes" ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"}
            className="font-medium text-ember-400 hover:text-ember-300"
          >
            Sign in
          </Link>
        </>
      }
    >
      <AuthMethods next={next} googleLabel="Sign up with Google">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {error && <FormAlert>{error}</FormAlert>}
          <TextField
            label="Name"
            autoComplete="name"
            autoFocus
            error={errors.name?.message}
            {...register("name")}
          />
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />
          <TextField
            label="Password"
            type="password"
            autoComplete="new-password"
            hint="At least 8 characters"
            error={errors.password?.message}
            {...register("password")}
          />
          <TextField
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            error={errors.confirm?.message}
            {...register("confirm")}
          />
          <Button type="submit" size="lg" className="w-full rounded-lg" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />} Create account
          </Button>
        </form>
      </AuthMethods>
      <p className="mt-5 text-center text-xs text-steel-500">
        By continuing you agree to our{" "}
        <Link to="/terms" className="underline hover:text-steel-300">
          Terms
        </Link>{" "}
        and{" "}
        <Link to="/privacy" className="underline hover:text-steel-300">
          Privacy policy
        </Link>
        .
      </p>
    </AuthLayout>
  );
}
