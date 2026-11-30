import { zodResolver } from "@hookform/resolvers/zod";
import {
  AVATAR_MAX_BYTES,
  AVATAR_TYPES,
  ENGLISH_LEVELS,
  EnglishLevelSchema,
  type MeDto,
  PasswordSchema,
  type StatsDto,
  UsernameSchema,
} from "@ishadow/shared/api";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  Bell,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Film,
  Flame,
  HelpCircle,
  Keyboard,
  Laptop,
  Loader2,
  Lock,
  LogOut,
  Mic,
  Monitor,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Trash2,
  User,
  Volume2,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router";
import { z } from "zod";
import { useEmailPasswordEnabled } from "@/components/auth/AuthMethods";
import { ErrorState } from "@/components/ErrorState";
import { PageMeta } from "@/components/PageMeta";
import { Button } from "@/components/ui/button";
import { FormAlert, SelectMenu, TextField } from "@/components/ui/form";
import { Segmented } from "@/components/ui/segmented";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useAccountPreferences } from "@/hooks/useAccountPreferences";
import { useAsync } from "@/hooks/useAsync";
import { ApiError, api, errorMessage } from "@/lib/api";
import { authClient, authErrorMessage, refreshSession, signOutToLanding } from "@/lib/auth";
import { uploadToStorage } from "@/lib/upload";
import { cn } from "@/lib/utils";
import { LANGUAGES, LEVEL_LABELS } from "../auth/OnboardingPage";
import { ResendButton } from "../auth/VerifyEmailPage";

const EASE = [0.16, 1, 0.3, 1] as const;

type AccountTab = "profile" | "studio" | "preferences" | "security";

export function AccountPage() {
  const [activeTab, setActiveTab] = useState<AccountTab>("profile");

  const data = useAsync(async (signal) => {
    const [me, stats] = await Promise.all([
      api.me(signal),
      api.stats(signal).catch(() => null),
    ]);
    return { me, stats };
  }, []);

  return (
    <div className="min-h-dvh pb-24">
      <PageMeta title="Account · iShadow" />
      <main className="mx-auto max-w-5xl space-y-8 px-4 pt-8 sm:px-6 sm:pt-10">
        {/* Header with Title and Identity Overview */}
        <header className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: EASE }}
            className="min-w-0"
          >
            <p className="eyebrow">Personal hub</p>
            <h1 className="mt-1 font-display text-4xl leading-none tracking-display text-steel-50 sm:text-5xl">
              Account <span className="text-ember-500">settings</span>
            </h1>
            <p className="mt-2 max-w-xl text-steel-300">
              Manage your personal identity, learning goals, audio studio defaults, and security sessions.
            </p>
          </motion.div>

          {data.status === "loading" && <div className="h-28 animate-pulse rounded-2xl bg-night/60" />}
          {data.status === "error" && <ErrorState error={data.error} onRetry={data.reload} />}
          {data.status === "success" && (
            <AccountHud me={data.data.me} stats={data.data.stats} onAvatarUpdated={data.reload} />
          )}
        </header>

        {data.status === "success" && (
          <div className="space-y-6">
            {/* Category Navigation Tabs */}
            <div className="flex overflow-x-auto pb-1 scrollbar-none">
              <Segmented<AccountTab>
                value={activeTab}
                onChange={setActiveTab}
                aria-label="Account settings categories"
                options={[
                  {
                    value: "profile",
                    label: (
                      <span className="flex items-center gap-2">
                        <User className="size-4" /> Profile &amp; Goals
                      </span>
                    ),
                  },
                  {
                    value: "studio",
                    label: (
                      <span className="flex items-center gap-2">
                        <Mic className="size-4" /> Studio &amp; Audio
                      </span>
                    ),
                  },
                  {
                    value: "preferences",
                    label: (
                      <span className="flex items-center gap-2">
                        <Sliders className="size-4" /> Preferences
                      </span>
                    ),
                  },
                  {
                    value: "security",
                    label: (
                      <span className="flex items-center gap-2">
                        <ShieldCheck className="size-4" /> Security &amp; Devices
                      </span>
                    ),
                  },
                ]}
              />
            </div>

            {/* Tab Panels */}
            <AnimatePresence mode="wait">
              {activeTab === "profile" && (
                <motion.div
                  key="profile"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="space-y-6"
                >
                  <ProfileSection me={data.data.me} onSaved={data.reload} />
                  <GoalsSection me={data.data.me} onSaved={data.reload} />
                </motion.div>
              )}

              {activeTab === "studio" && (
                <motion.div
                  key="studio"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="space-y-6"
                >
                  <StudioDefaultsSection />
                  <AudioHardwareSection />
                </motion.div>
              )}

              {activeTab === "preferences" && (
                <motion.div
                  key="preferences"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="space-y-6"
                >
                  <PracticePreferencesSection />
                  <ShortcutsGuideSection />
                </motion.div>
              )}

              {activeTab === "security" && (
                <motion.div
                  key="security"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2, ease: EASE }}
                  className="space-y-6"
                >
                  <EmailSection me={data.data.me} />
                  <PasswordSectionIfEnabled />
                  <SessionsSection />
                  <DangerSection />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}

/* ───────────────────────────── HUD Overview ───────────────────────────── */

function AccountHud({
  me,
  stats,
  onAvatarUpdated,
}: {
  me: MeDto;
  stats: StatsDto | null;
  onAvatarUpdated: () => void;
}) {
  const [uploading, setUploading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) {
      return setError("Use a JPG, PNG or WebP image.");
    }
    if (file.size > AVATAR_MAX_BYTES) {
      return setError("Images can be at most 2 MB.");
    }
    try {
      setUploading(0);
      const { upload, publicUrl } = await api.avatarUpload(file.type);
      await uploadToStorage(upload, file, setUploading);
      await api.updateMe({ avatarUrl: publicUrl });
      await refreshSession();
      onAvatarUpdated();
    } catch (err) {
      setError(errorMessage(err, "Upload failed"));
    } finally {
      setUploading(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const displayName = me.displayName || me.name;
  const streak = stats?.currentStreak ?? 0;
  const minutes = stats?.totalMinutes ?? 0;

  return (
    <div className="glass-card relative overflow-hidden rounded-2xl p-5 sm:p-6">
      {/* Background ambient lighting */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-12 -top-12 size-48 rounded-full bg-ember-500/[0.08] blur-3xl"
      />

      <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        {/* User Identity */}
        <div className="flex items-center gap-4">
          <div className="relative group shrink-0">
            <UserAvatar
              imageUrl={me.avatarUrl}
              fallbackImageUrl={me.image}
              identifier={me.id}
              name={displayName}
              size={68}
              className="ring-2 ring-white/[0.08] transition-transform duration-base group-hover:scale-105"
            />
            {uploading !== null ? (
              <span className="absolute inset-0 grid place-items-center rounded-full bg-void/80 text-xs font-semibold text-steel-50">
                {Math.round(uploading * 100)}%
              </span>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                title="Change profile photo"
                className="absolute inset-0 grid place-items-center rounded-full bg-void/60 text-white opacity-0 transition-opacity duration-fast group-hover:opacity-100 focus-visible:opacity-100"
              >
                <Camera className="size-5" />
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept={AVATAR_TYPES.join(",")}
              className="hidden"
              onChange={(e) => void pickAvatar(e.target.files?.[0])}
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-xl font-bold tracking-tight text-steel-50">{displayName}</h2>
              <span className="rounded-full border border-white/[0.08] bg-white/[0.05] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-steel-300">
                {me.role === "admin" ? "Admin" : "Shadow Member"}
              </span>
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 font-mono text-sm text-ember-400">
              <span>@{me.username || "username"}</span>
              {me.emailVerified && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/10 px-1.5 py-0.2 text-[10px] font-medium text-emerald-400">
                  <BadgeCheck className="size-3" /> verified
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Live Metrics Chips */}
        <div className="flex flex-wrap items-center gap-2.5">
          {streak > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-ember-500/25 bg-ember-500/10 px-3.5 py-2">
              <Flame className="size-4 text-ember-400" />
              <div>
                <p className="font-mono text-xs font-bold leading-tight text-ember-300">{streak} day streak</p>
                <p className="text-[10px] text-ember-400/80">Active rhythm</p>
              </div>
            </div>
          )}

          {minutes > 0 && (
            <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2">
              <Clock className="size-4 text-steel-400" />
              <div>
                <p className="font-mono text-xs font-bold leading-tight text-steel-100">{minutes} min</p>
                <p className="text-[10px] text-steel-400">Total practice</p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2">
            <Award className="size-4 text-steel-400" />
            <div>
              <p className="font-mono text-xs font-bold leading-tight text-steel-100">
                {LEVEL_LABELS[me.englishLevel ?? "B1"]}
              </p>
              <p className="text-[10px] text-steel-400">Target level</p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2">
            <Calendar className="size-4 text-steel-400" />
            <div>
              <p className="font-mono text-xs font-bold leading-tight text-steel-100">
                {new Date(me.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
              </p>
              <p className="text-[10px] text-steel-400">Joined</p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="mt-3">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── Section Container ───────────────────────────── */

function CardSection({
  title,
  description,
  icon: Icon,
  badge,
  children,
  className,
}: {
  title: string;
  description?: string;
  icon?: typeof User;
  badge?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("glass-card relative overflow-hidden rounded-2xl p-5 sm:p-7", className)}>
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] pb-4">
        <div className="flex items-start gap-3">
          {Icon && (
            <div className="grid size-9 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-ember-400">
              <Icon className="size-4.5" />
            </div>
          )}
          <div>
            <h2 className="text-base font-bold text-steel-50 sm:text-lg">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-steel-400 sm:text-sm">{description}</p>}
          </div>
        </div>
        {badge}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/* ───────────────────────────── Profile & Goals ───────────────────────────── */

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
      reset({
        displayName: saved.displayName ?? "",
        username: saved.username ?? "",
        nativeLanguage: saved.nativeLanguage ?? "",
        englishLevel: saved.englishLevel ?? "B1",
      });
      setStatus({ kind: "success", text: "Profile changes saved." });
      onSaved();
      setTimeout(() => setStatus(null), 3000);
    } catch (err) {
      if (err instanceof ApiError && err.code === "USERNAME_TAKEN") {
        setError("username", { message: "That username is already taken" });
      } else {
        setStatus({ kind: "error", text: errorMessage(err) });
      }
    }
  });

  const pickAvatar = async (file: File | undefined) => {
    if (!file) return;
    setStatus(null);
    if (!(AVATAR_TYPES as readonly string[]).includes(file.type)) {
      return setStatus({ kind: "error", text: "Use a JPG, PNG or WebP image." });
    }
    if (file.size > AVATAR_MAX_BYTES) {
      return setStatus({ kind: "error", text: "Images can be at most 2 MB." });
    }
    try {
      setUploading(0);
      const { upload, publicUrl } = await api.avatarUpload(file.type);
      await uploadToStorage(upload, file, setUploading);
      await api.updateMe({ avatarUrl: publicUrl });
      await refreshSession();
      setAvatar(publicUrl);
      onSaved();
    } catch (err) {
      setStatus({ kind: "error", text: errorMessage(err, "Upload failed") });
    } finally {
      setUploading(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <CardSection
      title="Profile Identity"
      description="Your public handle and language profile on iShadow."
      icon={User}
    >
      <div className="mb-6 flex flex-wrap items-center gap-5 rounded-xl border border-white/[0.04] bg-white/[0.02] p-4">
        <div className="relative">
          <UserAvatar
            imageUrl={avatar}
            fallbackImageUrl={me.image}
            identifier={me.id}
            name={me.displayName || me.name}
            alt={`${me.displayName || me.name}'s profile picture`}
            size={76}
            className="ring-2 ring-white/[0.08]"
          />
          {uploading !== null && (
            <span className="absolute inset-0 grid place-items-center rounded-full bg-void/80 text-xs font-semibold text-steel-50">
              {Math.round(uploading * 100)}%
            </span>
          )}
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
              disabled={uploading !== null}
            >
              <Camera className="size-4" /> Change picture
            </Button>
            {avatar && (
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await api.updateMe({ avatarUrl: null });
                  await refreshSession();
                  setAvatar(null);
                  onSaved();
                }}
              >
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-steel-400">JPG, PNG or WebP, up to 2 MB.</p>
          <input
            ref={fileRef}
            type="file"
            accept={AVATAR_TYPES.join(",")}
            className="hidden"
            onChange={(e) => void pickAvatar(e.target.files?.[0])}
          />
        </div>
      </div>

      <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2" noValidate>
        <TextField
          label="Display name"
          placeholder="e.g. Maya Lin"
          error={errors.displayName?.message}
          {...register("displayName")}
        />
        <TextField
          label="Username"
          autoComplete="username"
          placeholder="e.g. mayalin"
          hint="Visible in duet recordings and community leaderboards"
          error={errors.username?.message}
          {...register("username")}
        />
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
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2 pt-2">
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Save profile
          </Button>
          {status && (
            <span
              className={
                status.kind === "success"
                  ? "flex items-center gap-1.5 text-sm font-medium text-emerald-400"
                  : "text-sm text-blood"
              }
            >
              {status.kind === "success" && <CheckCircle2 className="size-4" />}
              {status.text}
            </span>
          )}
        </div>
      </form>
    </CardSection>
  );
}

function GoalsSection({ me: _me, onSaved: _onSaved }: { me: MeDto; onSaved: () => void }) {
  const { preferences, update } = useAccountPreferences();

  return (
    <CardSection
      title="Daily Practice Benchmark"
      description="Calibrate your daily streak target for the ShadowCore progress monitor."
      icon={Flame}
    >
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-steel-200 block mb-2">Daily Shadowing Target</label>
          <Segmented<number>
            value={preferences.dailyGoalMinutes}
            onChange={(val) => update({ dailyGoalMinutes: val })}
            aria-label="Daily shadowing goal"
            options={[
              { value: 5, label: "5 min · Warmup" },
              { value: 15, label: "15 min · Recommended" },
              { value: 30, label: "30 min · Intensive" },
              { value: 45, label: "45 min · Actor" },
            ]}
          />
        </div>
        <p className="text-xs text-steel-400">
          Consistent 15-minute shadowing daily yields significant rhythm, intonation, and muscle-memory retention gains over time.
        </p>
      </div>
    </CardSection>
  );
}

/* ───────────────────────────── Studio & Audio Defaults ───────────────────────────── */

function StudioDefaultsSection() {
  const { preferences, update } = useAccountPreferences();

  return (
    <CardSection
      title="Recording Studio Defaults"
      description="Configure default layout, camera mirroring, and countdown timer for your recording takes."
      icon={Film}
    >
      <div className="space-y-5">
        <div>
          <label className="text-sm font-medium text-steel-200 block mb-2">Default Duet Layout</label>
          <Segmented<"side-by-side" | "pip" | "stacked">
            value={preferences.defaultLayout}
            onChange={(val) => update({ defaultLayout: val })}
            aria-label="Default duet layout"
            options={[
              { value: "side-by-side", label: "Side-by-side (Duet)" },
              { value: "pip", label: "Picture-in-picture" },
              { value: "stacked", label: "Stacked (Vertical)" },
            ]}
          />
          <p className="mt-1.5 text-xs text-steel-400">
            How your camera and the native movie scene are arranged when opening the recording studio.
          </p>
        </div>

        <div className="divide-y divide-white/[0.05] border-t border-white/[0.05] pt-2">
          <Toggle
            id="toggle-mirror"
            label="Auto-mirror front camera"
            description="Flips your webcam view horizontally like a mirror so gestures feel natural."
            checked={preferences.autoMirrorCamera}
            onChange={(v) => update({ autoMirrorCamera: v })}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3">
            <div>
              <label className="text-sm font-medium text-steel-100 block">Lead-in countdown</label>
              <p className="text-xs text-steel-400 mt-0.5">
                Countdown beeps before the scene rolls and recording begins.
              </p>
            </div>
            <Segmented<number>
              value={preferences.countdownSeconds}
              onChange={(val) => update({ countdownSeconds: val })}
              size="sm"
              aria-label="Countdown duration"
              options={[
                { value: 0, label: "Off" },
                { value: 3, label: "3 sec" },
                { value: 5, label: "5 sec" },
              ]}
            />
          </div>
        </div>
      </div>
    </CardSection>
  );
}

function AudioHardwareSection() {
  const { preferences, update } = useAccountPreferences();
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedMic, setSelectedMic] = useState<string>(() => localStorage.getItem("ishadow.micId") ?? "default");

  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then((devs) => {
        const audioInputs = devs.filter((d) => d.kind === "audioinput");
        setDevices(audioInputs);
      }).catch(() => {});
    }
  }, []);

  const handleMicChange = (id: string) => {
    setSelectedMic(id);
    try {
      localStorage.setItem("ishadow.micId", id);
    } catch {}
  };

  return (
    <CardSection
      title="Microphone & Audio Processing"
      description="Manage speech input fidelity and browser acoustic filters."
      icon={Mic}
    >
      <div className="space-y-4">
        {devices.length > 0 && (
          <div>
            <label className="text-sm font-medium text-steel-200 block mb-1.5">Preferred Microphone</label>
            <select
              value={selectedMic}
              onChange={(e) => handleMicChange(e.target.value)}
              className="h-11 w-full rounded-lg border border-white/[0.09] bg-black/35 px-3.5 text-sm text-steel-50 focus:border-ember-500/70 focus:outline-none focus:ring-2 focus:ring-ember-500/20"
            >
              <option value="default">System Default</option>
              {devices.map((d, i) => (
                <option key={d.deviceId || i} value={d.deviceId}>
                  {d.label || `Microphone ${i + 1}`}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="divide-y divide-white/[0.05] border-t border-white/[0.05] pt-2">
          <Toggle
            id="toggle-echo"
            label="Acoustic echo cancellation"
            description="Prevents movie playback from leaking into your microphone feed during rehearsal."
            checked={preferences.echoCancellation}
            onChange={(v) => update({ echoCancellation: v })}
          />

          <Toggle
            id="toggle-noise"
            label="Background noise suppression"
            description="Filters fan noise, air conditioning, and room reflections for clearer voice playback."
            checked={preferences.noiseSuppression}
            onChange={(v) => update({ noiseSuppression: v })}
          />
        </div>
      </div>
    </CardSection>
  );
}

/* ───────────────────────────── Practice & Interface ───────────────────────────── */

function PracticePreferencesSection() {
  const { preferences, update, reset } = useAccountPreferences();

  return (
    <CardSection
      title="Shadowing & Interface"
      description="Playback automation, sound feedback cues, and subtitles."
      icon={Sliders}
      badge={
        <Button variant="ghost" size="sm" onClick={reset} title="Reset to defaults">
          <RotateCcw className="size-3.5" /> Reset
        </Button>
      }
    >
      <div className="divide-y divide-white/[0.05]">
        <Toggle
          id="toggle-autoadvance"
          label="Auto-advance lines"
          description="Automatically proceed to the next dialogue cue when your repetition loop completes."
          checked={preferences.autoAdvance}
          onChange={(v) => update({ autoAdvance: v })}
        />

        <Toggle
          id="toggle-sounds"
          label="Audio feedback chimes"
          description="Plays subtle positive chimes when completing scenes and finishing takes."
          checked={preferences.soundEffects}
          onChange={(v) => update({ soundEffects: v })}
        />

        <Toggle
          id="toggle-phonetics"
          label="Phonetic & IPA pronunciation hints"
          description="Display phonetic syllable breaks alongside movie subtitles when available."
          checked={preferences.showPhoneticHints}
          onChange={(v) => update({ showPhoneticHints: v })}
        />

        <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <label className="text-sm font-medium text-steel-100 block">Daily practice reminder</label>
            <p className="text-xs text-steel-400 mt-0.5">
              Receive a gentle browser alert to protect your practice streak.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="time"
              disabled={!preferences.reminderEnabled}
              value={preferences.reminderTime}
              onChange={(e) => update({ reminderTime: e.target.value })}
              className="h-8 rounded-md border border-white/[0.08] bg-black/40 px-2 text-xs text-steel-100 focus:outline-none focus:ring-1 focus:ring-ember-500 disabled:opacity-40"
            />
            <button
              type="button"
              role="switch"
              aria-checked={preferences.reminderEnabled}
              onClick={() => update({ reminderEnabled: !preferences.reminderEnabled })}
              className={cn(
                "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-500",
                preferences.reminderEnabled ? "bg-ember-500" : "bg-white/[0.12]"
              )}
            >
              <span
                className={cn(
                  "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                  preferences.reminderEnabled ? "translate-x-5" : "translate-x-0"
                )}
              />
            </button>
          </div>
        </div>
      </div>
    </CardSection>
  );
}

function ShortcutsGuideSection() {
  const shortcuts = [
    { key: "Space", desc: "Play or pause scene video" },
    { key: "R", desc: "Start or stop camera take in studio" },
    { key: "←", desc: "Jump to previous dialogue cue" },
    { key: "→", desc: "Jump to next dialogue cue" },
    { key: "L", desc: "Toggle continuous loop on current line" },
    { key: "Esc", desc: "Exit studio take or close modal" },
  ];

  return (
    <CardSection
      title="Studio Keyboard Shortcuts"
      description="Rehearse without lifting your hands from the keyboard."
      icon={Keyboard}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {shortcuts.map((s) => (
          <div
            key={s.key}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.05] bg-white/[0.02] px-3.5 py-2.5"
          >
            <span className="text-xs text-steel-300">{s.desc}</span>
            <kbd className="inline-flex min-w-7 items-center justify-center rounded-md border border-white/[0.15] bg-white/[0.06] px-2 py-0.5 font-mono text-xs font-semibold text-steel-100 shadow-xs">
              {s.key}
            </kbd>
          </div>
        ))}
      </div>
    </CardSection>
  );
}

/* ───────────────────────────── Security & Devices ───────────────────────────── */

function EmailSection({ me }: { me: MeDto }) {
  return (
    <CardSection
      title="Primary Email"
      description="Your verified communication address for security alerts and account recovery."
      icon={ShieldCheck}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.05] bg-white/[0.02] p-4">
        <div>
          <p className="text-sm font-semibold text-steel-50">{me.email}</p>
          <p className="text-xs text-steel-400 mt-0.5">Primary login credential</p>
        </div>

        {me.emailVerified ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-400">
            <BadgeCheck className="size-4" /> Verified
          </span>
        ) : (
          <span className="rounded-full border border-ember-500/20 bg-ember-500/10 px-3 py-1 text-xs font-semibold text-ember-400">
            Not verified
          </span>
        )}
      </div>

      {!me.emailVerified && (
        <div className="mt-4 max-w-md">
          <p className="mb-3 text-xs text-steel-400">
            Verify your email to save duet recordings to your cloud library and share takes with coaches.
          </p>
          <ResendButton email={me.email} next="/account" />
        </div>
      )}
    </CardSection>
  );
}

const PasswordFormSchema = z
  .object({
    current: z.string().min(1, "Enter your current password"),
    password: PasswordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Passwords don't match",
  });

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
    const { error } = await authClient.changePassword({
      currentPassword: current,
      newPassword: password,
      revokeOtherSessions: true,
    });
    if (error) {
      setStatus({
        kind: "error",
        text:
          error.code === "INVALID_PASSWORD"
            ? "Your current password is wrong."
            : error.code === "CREDENTIAL_ACCOUNT_NOT_FOUND"
              ? "You sign in with Google, so there's no password to change."
              : authErrorMessage(error),
      });
      return;
    }
    reset();
    setStatus({ kind: "success", text: "Password changed. Your other devices were signed out." });
  });

  return (
    <CardSection
      title="Security Password"
      description="Updating your password revokes active sessions on all other devices."
      icon={Lock}
    >
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <TextField
          className="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]"
          label="Current password"
          type="password"
          autoComplete="current-password"
          error={errors.current?.message}
          {...register("current")}
        />
        <TextField
          label="New password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <TextField
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register("confirm")}
        />
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2 pt-1">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />} Change password
          </Button>
          {status && (
            <span className={status.kind === "success" ? "text-sm text-emerald-400" : "text-sm text-blood"}>
              {status.text}
            </span>
          )}
        </div>
      </form>
    </CardSection>
  );
}

function describeDevice(ua: string | null | undefined) {
  if (!ua) return { label: "Unknown device", mobile: false };
  const mobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Mac OS X/.test(ua) && !mobile
      ? "macOS"
      : /Android/.test(ua)
        ? "Android"
        : /iPhone|iPad/.test(ua)
          ? "iOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return { label: os ? `${browser} on ${os}` : browser, mobile };
}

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
    await authClient.revokeSessions();
    await signOutToLanding(navigate);
  };

  return (
    <CardSection
      title="Active Devices & Sessions"
      description="Signed-in sessions last 30 days and renew automatically during active use."
      icon={Laptop}
    >
      {sessions.status === "loading" && <div className="h-24 animate-pulse rounded-lg bg-black/20" />}
      {sessions.status === "error" && <FormAlert>{sessions.error.message}</FormAlert>}
      {sessions.status === "success" && (
        <ul className="divide-y divide-white/[0.06]">
          {sessions.data.map((s) => {
            const d = describeDevice(s.userAgent);
            const Icon = d.mobile ? Smartphone : Laptop;
            const isCurrent = s.token === current;
            return (
              <li key={s.id} className="flex items-center gap-3.5 py-3.5">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-steel-400">
                  <Icon className="size-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-steel-100 flex items-center gap-2">
                    {d.label}
                    {isCurrent && (
                      <span className="rounded-full border border-ember-500/25 bg-ember-500/15 px-2 py-0.5 text-[10px] font-semibold text-ember-400">
                        This device
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-steel-400 mt-0.5">
                    Signed in {new Date(s.createdAt).toLocaleDateString()} {showIp(s.ipAddress) ? `· ${s.ipAddress}` : ""}
                  </p>
                </div>
                {!isCurrent && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void revoke(s.token)}
                    disabled={busy !== null}
                    className="text-steel-400 hover:text-steel-100"
                  >
                    {busy === s.token ? <Loader2 className="size-4 animate-spin" /> : "Sign out"}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Button
        variant="outline"
        className="mt-5"
        onClick={signOutEverywhere}
        disabled={busy !== null}
      >
        {busy === "all" ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />} Sign out of all devices
      </Button>
    </CardSection>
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
      await signOutToLanding(navigate);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <section className="glass-card relative overflow-hidden rounded-2xl border border-blood/30 bg-blood/[0.04] p-5 sm:p-7">
      <div className="flex items-start gap-3 border-b border-blood/20 pb-4">
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-blood/10 text-blood">
          <Trash2 className="size-4.5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-steel-50 sm:text-lg">Delete Account</h2>
          <p className="mt-0.5 text-xs text-steel-400 sm:text-sm">
            Permanently deletes your profile, progress history, favorites, and every saved duet recording.
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-3">
        <TextField
          className="w-full max-w-xs"
          label='Type "DELETE" to confirm'
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="off"
        />
        <Button
          variant="destructive"
          onClick={remove}
          disabled={confirm !== "DELETE" || busy}
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Delete my account
        </Button>
      </div>

      {error && (
        <div className="mt-4">
          <FormAlert>{error}</FormAlert>
        </div>
      )}
    </section>
  );
}

/* ───────────────────────────── Accessible Switch Toggle ───────────────────────────── */

function Toggle({
  checked,
  onChange,
  disabled,
  label,
  description,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
  description?: string;
  id?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0 flex-1">
        <label htmlFor={id} className="text-sm font-medium text-steel-100 cursor-pointer block">
          {label}
        </label>
        {description && <p className="text-xs text-steel-400 mt-0.5">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-500 focus-visible:ring-offset-2 focus-visible:ring-offset-night disabled:opacity-40",
          checked ? "bg-ember-500" : "bg-white/[0.12]"
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
            checked ? "translate-x-5" : "translate-x-0"
          )}
        />
      </button>
    </div>
  );
}
