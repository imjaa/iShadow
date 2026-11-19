import { zodResolver } from "@hookform/resolvers/zod";
import { ENGLISH_LEVELS, EnglishLevelSchema, UsernameSchema } from "@ishadow/shared/api";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router";
import { z } from "zod";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { Button } from "@/components/ui/button";
import { FormAlert, SelectMenu, TextField } from "@/components/ui/form";
import { useAuth } from "@/hooks/useAuth";
import { ApiError, api, errorMessage } from "@/lib/api";
import { refreshSession, safeNext } from "@/lib/auth";

export const LEVEL_LABELS: Record<(typeof ENGLISH_LEVELS)[number], string> = {
  A1: "A1 · Beginner",
  A2: "A2 · Elementary",
  B1: "B1 · Intermediate",
  B2: "B2 · Upper intermediate",
  C1: "C1 · Advanced",
  C2: "C2 · Proficient",
};

export const LANGUAGES = [
  "Amharic", "Arabic", "Bengali", "Chinese (Mandarin)", "French", "German", "Hindi", "Indonesian", "Italian", "Japanese",
  "Korean", "Persian", "Polish", "Portuguese", "Russian", "Spanish", "Swahili", "Thai", "Turkish", "Ukrainian", "Urdu", "Vietnamese", "Other",
];

const Schema = z.object({
  username: UsernameSchema,
  displayName: z.string().trim().min(1, "Enter a display name").max(50),
  nativeLanguage: z.string().min(2, "Pick your native language"),
  englishLevel: EnglishLevelSchema,
});
type Values = z.input<typeof Schema>;

export function OnboardingPage() {
  return (
    <RequireAuth skipOnboarding>
      <OnboardingForm />
    </RequireAuth>
  );
}

function OnboardingForm() {
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));
  const navigate = useNavigate();
  const { user } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const suggested = (user?.name ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 20);
  const {
    register,
    control,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(Schema),
    defaultValues: { username: suggested.length >= 3 ? suggested : "", displayName: user?.name ?? "", nativeLanguage: "", englishLevel: "B1" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    try {
      await api.onboarding(values);
      await refreshSession();
      navigate(next, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === "USERNAME_TAKEN") setFieldError("username", { message: "That username is taken" });
      else setError(errorMessage(err));
    }
  });

  return (
    <AuthLayout title="Set up your profile" subtitle="Two quick questions so we can suggest the right scenes.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <FormAlert>{error}</FormAlert>}
        <TextField label="Username" autoComplete="username" autoFocus hint="Letters, numbers and _ · 3–24 characters" error={errors.username?.message} {...register("username")} />
        <TextField label="Display name" autoComplete="nickname" error={errors.displayName?.message} {...register("displayName")} />
        <Controller
          name="nativeLanguage"
          control={control}
          render={({ field }) => (
            <SelectMenu
              label="Native language"
              error={errors.nativeLanguage?.message}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              options={LANGUAGES.map((l) => ({ value: l, label: l }))}
            />
          )}
        />
        <Controller
          name="englishLevel"
          control={control}
          render={({ field }) => (
            <SelectMenu
              label="Your English level"
              hint="Not sure? B1 means you can follow most everyday conversations."
              error={errors.englishLevel?.message}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              options={ENGLISH_LEVELS.map((l) => ({ value: l, label: LEVEL_LABELS[l] }))}
            />
          )}
        />
        <Button type="submit" size="lg" className="w-full rounded-lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />} Start practicing
        </Button>
      </form>
    </AuthLayout>
  );
}
