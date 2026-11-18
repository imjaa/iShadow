import { zodResolver } from "@hookform/resolvers/zod";
import { PasswordSchema } from "@shadowspeak/shared/api";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router";
import { z } from "zod";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormAlert, TextField } from "@/components/ui/form";
import { authClient, authErrorMessage } from "@/lib/auth";
import { cn } from "@/lib/utils";

const ForgotSchema = z.object({ email: z.email("Enter a valid email") });

export function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof ForgotSchema>>({ resolver: zodResolver(ForgotSchema) });

  const onSubmit = handleSubmit(async ({ email }) => {
    setError(null);
    const { error: err } = await authClient.requestPasswordReset({ email, redirectTo: `${window.location.origin}/reset-password` });
    if (err) setError(authErrorMessage(err));
    else setSentTo(email);
  });

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="Enter your email and we'll send you a link to choose a new password."
      footer={
        <Link to="/sign-in" className="font-medium text-ember-400 hover:text-ember-300">
          Back to sign in
        </Link>
      }
    >
      {sentTo ? (
        // Same message whether or not the account exists (no email enumeration).
        <FormAlert kind="success">
          If an account exists for <span className="font-medium">{sentTo}</span>, a reset link is on its way. It expires in 1 hour.
        </FormAlert>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {error && <FormAlert>{error}</FormAlert>}
          <TextField label="Email" type="email" autoComplete="email" autoFocus error={errors.email?.message} {...register("email")} />
          <Button type="submit" size="lg" className="w-full rounded-lg" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />} Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

const ResetSchema = z
  .object({ password: PasswordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof ResetSchema>>({ resolver: zodResolver(ResetSchema) });

  if (!token || params.get("error")) {
    return (
      <AuthLayout title="Link expired" subtitle="This reset link is invalid or has expired.">
        <Link to="/forgot-password" className={cn(buttonVariants({ size: "lg" }), "w-full rounded-lg")}>
          Send a new link
        </Link>
      </AuthLayout>
    );
  }

  const onSubmit = handleSubmit(async ({ password }) => {
    setError(null);
    const { error: err } = await authClient.resetPassword({ newPassword: password, token });
    if (err) setError(err.code === "INVALID_TOKEN" ? "This reset link has expired. Request a new one." : authErrorMessage(err));
    else setDone(true);
  });

  return (
    <AuthLayout title="Choose a new password" subtitle={done ? undefined : "You'll be signed out on your other devices."}>
      {done ? (
        <div className="space-y-4">
          <FormAlert kind="success">Your password was changed.</FormAlert>
          <Link to="/sign-in" className={cn(buttonVariants({ size: "lg" }), "w-full rounded-lg")}>
            Sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {error && <FormAlert>{error}</FormAlert>}
          <TextField label="New password" type="password" autoComplete="new-password" autoFocus hint="At least 8 characters" error={errors.password?.message} {...register("password")} />
          <TextField label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
          <Button type="submit" size="lg" className="w-full rounded-lg" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />} Save password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
