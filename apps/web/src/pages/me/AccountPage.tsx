import { zodResolver } from "@hookform/resolvers/zod";
import { AVATAR_MAX_BYTES, AVATAR_TYPES, ENGLISH_LEVELS, EnglishLevelSchema, type MeDto, PasswordSchema, UsernameSchema } from "@ishadow/shared/api";
import { BadgeCheck, Camera, Laptop, Loader2, LogOut, Smartphone, Trash2 } from "lucide-react";
import { type ReactNode, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { z } from "zod";
import { useEmailPasswordEnabled } from "@/components/auth/AuthMethods";
import { Avatar } from "@/components/auth/UserMenu";
import { AppHeader } from "@/components/shell/AppHeader";
import { ErrorState } from "@/components/ErrorState";
import { PageMeta } from "@/components/PageMeta";
import { Button } from "@/components/ui/button";
import { FormAlert, SelectMenu, TextField } from "@/components/ui/form";
import { useAsync } from "@/hooks/useAsync";
import { ApiError, api, errorMessage } from "@/lib/api";
import { authClient, authErrorMessage, refreshSession } from "@/lib/auth";
import { uploadToStorage } from "@/lib/upload";
import { LANGUAGES, LEVEL_LABELS } from "../auth/OnboardingPage";
import { ResendButton } from "../auth/VerifyEmailPage";

export function AccountPage() {
  const me = useAsync((signal) => api.me(signal), []);
  return (
    <div className="min-h-dvh pb-20">
      <PageMeta title="Account · iShadow" />
      <AppHeader crumbs={[{ label: "Account" }]} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 pt-10 sm:px-6">
        <h1 className="font-display text-5xl tracking-display text-steel-50">Account</h1>
        {me.status === "loading" && <div className="h-64 animate-pulse rounded-2xl bg-night" />}
        {me.status === "error" && <ErrorState error={me.error} onRetry={me.reload} />}
        {me.status === "success" && (
          <>
            <ProfileSection me={me.data} onSaved={me.reload} />
            <EmailSection me={me.data} />
            <PasswordSectionIfEnabled />
            <SessionsSection />
            <DangerSection />
          </>
        )}
      </main>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="glass-card rounded-2xl p-5 sm:p-7">
      <h2 className="text-lg font-semibold text-steel-50">{title}</h2>
      {description && <p className="mt-1 text-sm text-steel-400">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

const ProfileSchema = z.object({
  displayName: z.string().trim().min(1, "Enter a display name").max(50),
  username: UsernameSchema,
  nativeLanguage: z.string().min(2, "Pick a language"),
  englishLevel: EnglishLevelSchema,
});

function ProfileSection({ me, onSaved }: { me: MeDto; onSaved: () => void }) {
  const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [avatar, setAvatar] = useState(me.avatarUrl);
  const [uploading, setUploading] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
    reset,
  } = useForm<z.input<typeof ProfileSchema>>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      displayName: me.displayName ?? me.name,
      username: me.username ?? "",
      nativeLanguage: me.nativeLanguage ?? "",
      englishLevel: me.englishLevel ?? "B1",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setStatus(null);
    try {
      const saved = await api.updateMe(values);
      await refreshSession();
      reset({ displayName: saved.displayName ?? "", username: saved.username ?? "", nativeLanguage: saved.nativeLanguage ?? "", englishLevel: saved.englishLevel ?? "B1" });
      setStatus({ kind: "success", text: "Profile saved." });
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.code === "USERNAME_TAKEN") setError("username", { message: "That username is taken" });
      else setStatus({ kind: "error", text: errorMessage(err) });
    }
  });

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setStatus(null);
    if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) return setStatus({ kind: "error", text: "Use a JPG, PNG or WebP image." });
    if (file.size > AVATAR_MAX_BYTES) return setStatus({ kind: "error", text: "Images can be at most 2 MB." });
    try {
      setUploading(0);
      const { upload, publicUrl } = await api.avatarUpload(file.type);
      await uploadToStorage(upload, file, setUploading);
      await api.updateMe({ avatarUrl: publicUrl });
      await refreshSession();
      setAvatar(publicUrl);
    } catch (err) {
      setStatus({ kind: "error", text: errorMessage(err, "Upload failed") });
    } finally {
      setUploading(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <Section title="Profile">
      <div className="mb-6 flex items-center gap-4">
        <div className="relative">
          <Avatar name={me.displayName || me.name} src={avatar} className="size-20 text-2xl" />
          {uploading !== null && (
            <span className="absolute inset-0 grid place-items-center rounded-full bg-void/70 text-xs font-semibold text-steel-50">{Math.round(uploading * 100)}%</span>
          )}
        </div>
        <div>
          <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={uploading !== null}>
            <Camera /> Change photo
          </Button>
          <p className="mt-1.5 text-xs text-steel-400">JPG, PNG or WebP, up to 2 MB.</p>
          <input ref={fileRef} type="file" accept={AVATAR_TYPES.join(",")} className="hidden" onChange={(e) => void pickAvatar(e.target.files?.[0])} />
        </div>
      </div>
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField label="Display name" error={errors.displayName?.message} {...register("displayName")} />
        <TextField label="Username" autoComplete="username" error={errors.username?.message} {...register("username")} />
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
              label="English level"
              error={errors.englishLevel?.message}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              options={ENGLISH_LEVELS.map((l) => ({ value: l, label: LEVEL_LABELS[l] }))}
            />
          )}
        />
        <div className="flex items-center gap-3 sm:col-span-2">
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting && <Loader2 className="animate-spin" />} Save profile
          </Button>
          {status && <span className={status.kind === "success" ? "text-sm text-emerald-400" : "text-sm text-blood"}>{status.text}</span>}
        </div>
      </form>
    </Section>
  );
}

function EmailSection({ me }: { me: MeDto }) {
  return (
    <Section title="Email">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-steel-100">{me.email}</span>
        {me.emailVerified ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-400">
            <BadgeCheck className="size-3.5" /> Verified
          </span>
        ) : (
          <span className="rounded-full bg-ember-500/10 px-2 py-0.5 text-xs font-medium text-ember-400">Not verified</span>
        )}
      </div>
      {!me.emailVerified && (
        <div className="mt-4 max-w-sm">
          <p className="mb-3 text-sm text-steel-400">Verify your email to save recordings to your library.</p>
          <ResendButton email={me.email} next="/account" />
        </div>
      )}
    </Section>
  );
}

const PasswordFormSchema = z
  .object({ current: z.string().min(1, "Enter your current password"), password: PasswordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don't match" });

/** Hidden while sign-in is Google only (EMAIL_PASSWORD_AUTH=false). */
function PasswordSectionIfEnabled() {
  return useEmailPasswordEnabled() ? <PasswordSection /> : null;
}

function PasswordSection() {
  const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof PasswordFormSchema>>({ resolver: zodResolver(PasswordFormSchema) });

  const onSubmit = handleSubmit(async ({ current, password }) => {
    setStatus(null);
    const { error } = await authClient.changePassword({ currentPassword: current, newPassword: password, revokeOtherSessions: true });
    if (error) {
      setStatus({
        kind: "error",
        text: error.code === "INVALID_PASSWORD" ? "Your current password is wrong." : error.code === "CREDENTIAL_ACCOUNT_NOT_FOUND" ? "You sign in with Google, so there's no password to change." : authErrorMessage(error),
      });
      return;
    }
    reset();
    setStatus({ kind: "success", text: "Password changed. Your other devices were signed out." });
  });

  return (
    <Section title="Password" description="Changing it signs you out everywhere else.">
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField className="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]" label="Current password" type="password" autoComplete="current-password" error={errors.current?.message} {...register("current")} />
        <TextField label="New password" type="password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
        <TextField label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />} Change password
          </Button>
          {status && <span className={status.kind === "success" ? "text-sm text-emerald-400" : "text-sm text-blood"}>{status.text}</span>}
        </div>
      </form>
    </Section>
  );
}

function describeDevice(ua: string | null | undefined) {
  if (!ua) return { label: "Unknown device", mobile: false };
  const mobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) && !mobile ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "";
  return { label: os ? `${browser} on ${os}` : browser, mobile };
}

/** Hide loopback / unknown addresses (local development shows ::1 as zeros). */
function showIp(ip: string | null | undefined): ip is string {
  return !!ip && !/^(127\.|::1$|::ffff:127\.)/.test(ip) && !/^[0:]+1?$/.test(ip);
}

function SessionsSection() {
  const navigate = useNavigate();
  const current = authClient.useSession().data?.session.token;
  const sessions = useAsync(async () => {
    const { data, error } = await authClient.listSessions();
    if (error) throw new Error(authErrorMessage(error));
    return data;
  }, []);
  const [busy, setBusy] = useState<string | null>(null);

  const revoke = async (token: string) => {
    setBusy(token);
    await authClient.revokeSession({ token });
    setBusy(null);
    sessions.reload();
  };

  const signOutEverywhere = async () => {
    setBusy("all");
    await authClient.revokeSessions(); // includes this one
    await authClient.signOut().catch(() => undefined);
    navigate("/sign-in", { replace: true });
  };

  return (
    <Section title="Devices" description="Where you're signed in. Sessions last 30 days and renew while you use them.">
      {sessions.status === "loading" && <div className="h-24 animate-pulse rounded-lg bg-black/20" />}
      {sessions.status === "error" && <FormAlert>{sessions.error.message}</FormAlert>}
      {sessions.status === "success" && (
        <ul className="divide-y divide-white/[0.06]">
          {sessions.data.map((s) => {
            const d = describeDevice(s.userAgent);
            const Icon = d.mobile ? Smartphone : Laptop;
            const isCurrent = s.token === current;
            return (
              <li key={s.id} className="flex items-center gap-3 py-3">
                <Icon className="size-5 shrink-0 text-steel-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-steel-100">
                    {d.label} {isCurrent && <span className="ml-1 rounded-full bg-ember-500/15 px-1.5 py-px text-xs text-ember-400">This device</span>}
                  </p>
                  <p className="text-xs text-steel-400">
                    Signed in {new Date(s.createdAt).toLocaleDateString()} {showIp(s.ipAddress) ? `· ${s.ipAddress}` : ""}
                  </p>
                </div>
                {!isCurrent && (
                  <Button variant="ghost" size="sm" onClick={() => void revoke(s.token)} disabled={busy !== null}>
                    {busy === s.token ? <Loader2 className="animate-spin" /> : "Sign out"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Button variant="outline" className="mt-4" onClick={signOutEverywhere} disabled={busy !== null}>
        {busy === "all" ? <Loader2 className="animate-spin" /> : <LogOut />} Sign out of all devices
      </Button>
    </Section>
  );
}

function DangerSection() {
  const navigate = useNavigate();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.deleteAccount();
      await authClient.signOut().catch(() => undefined);
      navigate("/", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-blood/30 bg-blood/[0.04] p-5 sm:p-7">
      <h2 className="text-lg font-semibold text-steel-50">Delete account</h2>
      <p className="mt-1 text-sm text-steel-400">Permanently deletes your profile, progress, favorites and every saved recording. This can't be undone.</p>
      <div className="mt-5 flex flex-wrap items-end gap-3">
        <TextField className="w-full max-w-xs" label='Type "DELETE" to confirm' value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
        <Button variant="destructive" onClick={remove} disabled={confirm !== "DELETE" || busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Trash2 />} Delete my account
        </Button>
      </div>
      {error && (
        <div className="mt-3">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
    </section>
  );
}
