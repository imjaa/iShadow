import type { Scene } from "@ishadow/shared";
import type { SceneProgressDto, StatsDto } from "@ishadow/shared/api";
import { motion } from "framer-motion";
import { CheckCircle2, ChevronRight, Clock, Flame, Play, Trophy, Zap } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { PageMeta } from "@/components/PageMeta";
import { StreakTracker } from "@/components/progress/StreakTracker";
import { DifficultyBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useAsync } from "@/hooks/useAsync";
import { useLastScene } from "@/hooks/useLastScene";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

export function MyProgressPage() {
  const data = useAsync(async (signal) => {
    const [stats, progress, scenes] = await Promise.all([api.stats(signal), api.listProgress(signal), api.listScenes(signal)]);
    return { stats, progress, scenes: new Map<string, Scene>(scenes.map((s) => [s.id, s])) };
  }, []);
  const { last } = useLastScene();

  return (
    <div className="min-h-dvh">
      <PageMeta title="My progress · iShadow" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
        <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.42, ease: EASE }} className="min-w-0">
            <p className="eyebrow">Your practice</p>
            <h1 className="mt-1 font-display text-4xl leading-none tracking-display text-steel-50 sm:text-5xl">
              My <span className="text-ember-500">progress</span>
            </h1>
            <p className="mt-2 max-w-lg text-steel-300">
              {data.status === "success" ? summary(data.data.stats, data.data.progress.length) : "Streaks, practice time and every scene you've shadowed."}
            </p>
          </motion.div>
          {/* The sidebar has this button from md up; phones only get bottom tabs. */}
          <Link
            to={last ? `/scene/${last.slug}` : "/scenes"}
            className={cn(buttonVariants({ size: "lg" }), "w-full md:hidden")}
          >
            <Play className="fill-current" aria-hidden />
            {last ? "Continue practicing" : "Start practicing"}
          </Link>
        </header>

        {data.status === "loading" && <ProgressSkeleton />}
        {data.status === "error" && <ErrorState error={data.error} onRetry={data.reload} />}
        {data.status === "success" && <ProgressBody {...data.data} />}
      </main>
    </div>
  );
}

function ProgressBody({ stats, progress, scenes }: { stats: StatsDto; progress: SceneProgressDto[]; scenes: Map<string, Scene> }) {
  const rows = progress
    .filter((p) => scenes.has(p.sceneId))
    .sort((a, b) => (b.lastPracticedAt ?? "").localeCompare(a.lastPracticedAt ?? ""));

  return (
    <>
      <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat
          icon={<Flame />}
          label="Current streak"
          value={stats.currentStreak}
          unit={plural(stats.currentStreak, "day")}
          hint={stats.currentStreak > 0 ? "Keep it going today" : "Practice today to start one"}
          accent
        />
        <Stat icon={<Zap />} label="Longest streak" value={stats.longestStreak} unit={plural(stats.longestStreak, "day")} hint="Your personal best" />
        <Stat
          icon={<Clock />}
          label="Time practiced"
          {...splitMinutes(stats.totalMinutes)}
          hint={`Across ${stats.sessionsCount} ${plural(stats.sessionsCount, "session")}`}
        />
        <Stat
          icon={<Trophy />}
          label="Scenes completed"
          value={stats.scenesCompleted}
          hint={`Of ${rows.length} ${plural(rows.length, "scene")} practiced`}
        />
      </section>

      <StreakTracker stats={stats} />

      <ActivityChart days={stats.days} />

      <section aria-labelledby="practiced-heading" className="glass-card overflow-hidden rounded-2xl">
        <div className="flex items-baseline justify-between gap-4 px-5 pb-3 pt-5 sm:px-6">
          <h2 id="practiced-heading" className="text-lg font-semibold text-steel-50">
            Scenes you've practiced
          </h2>
          {rows.length > 0 && <span className="text-sm text-steel-400">{rows.length} total</span>}
        </div>

        {rows.length === 0 ? (
          <div className="px-5 pb-8 pt-2 sm:px-6">
            <p className="text-steel-300">Nothing yet. Pick a scene and shadow your first line.</p>
            <Link to="/scenes" className={cn(buttonVariants({ variant: "secondary" }), "mt-4")}>
              Browse scenes
            </Link>
          </div>
        ) : (
          <>
            <div
              aria-hidden
              className="hidden grid-cols-[minmax(0,1fr)_110px_110px_120px_20px] gap-4 border-y border-white/[0.06] bg-white/[0.02] px-6 py-2 text-[11px] font-semibold uppercase tracking-wide text-steel-500 md:grid"
            >
              <span>Scene</span>
              <span className="text-right">Lines</span>
              <span className="text-right">Completed</span>
              <span className="text-right">Last practiced</span>
              <span />
            </div>
            <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06] md:border-t-0">
              {rows.map((p) => (
                <SceneRow key={p.sceneId} p={p} scene={scenes.get(p.sceneId)!} />
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}

function SceneRow({ p, scene }: { p: SceneProgressDto; scene: Scene }) {
  const done = p.timesCompleted > 0;
  return (
    <li>
      <Link
        to={`/scene/${scene.slug}`}
        className="group grid grid-cols-[auto_minmax(0,1fr)_20px] items-center gap-4 px-4 py-3 transition-colors duration-fast hover:bg-white/[0.03] focus-visible:bg-white/[0.04] sm:px-6 md:grid-cols-[minmax(0,1fr)_110px_110px_120px_20px]"
      >
        <div className="col-span-2 flex min-w-0 items-center gap-4 md:col-span-1">
          <img
            src={scene.posterUrl}
            alt=""
            loading="lazy"
            className="aspect-video w-24 shrink-0 rounded-lg object-cover ring-1 ring-white/[0.08] sm:w-28"
          />
          <div className="min-w-0">
            <p className="truncate font-medium text-steel-50">{scene.title}</p>
            <p className="truncate text-sm text-steel-400">
              {scene.character} · {scene.show}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <DifficultyBadge difficulty={scene.difficulty} />
              {/* Compact stats on small screens; columns take over from md. */}
              <span className="text-xs text-steel-400 md:hidden">
                {p.completedLines.length} lines · {relativeDay(p.lastPracticedAt)}
              </span>
            </div>
          </div>
        </div>

        <span className="hidden text-right text-sm tabular-nums text-steel-200 md:block">{p.completedLines.length}</span>
        <span className="hidden justify-end md:flex">
          {done ? (
            <span className="inline-flex items-center gap-1.5 text-sm text-moss">
              <CheckCircle2 className="size-4" aria-hidden />
              {p.timesCompleted}×
            </span>
          ) : (
            <span className="text-sm text-steel-500">In progress</span>
          )}
        </span>
        <span className="hidden text-right text-sm text-steel-300 md:block">{relativeDay(p.lastPracticedAt)}</span>
        <ChevronRight className="size-5 text-steel-600 transition-transform duration-fast group-hover:translate-x-0.5 group-hover:text-steel-300" aria-hidden />
      </Link>
    </li>
  );
}

function Stat({ icon, label, value, unit, hint, accent }: { icon: ReactNode; label: string; value: number | string; unit?: string; hint?: string; accent?: boolean }) {
  return (
    <div className={cn("glass-card relative overflow-hidden rounded-2xl p-4 sm:p-5", accent && "border-ember-500/25")}>
      {accent && <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full bg-ember-500/15 blur-2xl" />}
      <div className="relative flex items-start justify-between gap-3">
        <p className="text-xs font-medium uppercase tracking-wide text-steel-400">{label}</p>
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg [&_svg]:size-4", accent ? "bg-ember-500/20 text-ember-400" : "bg-white/[0.05] text-steel-300")}>
          {icon}
        </span>
      </div>
      <p className="relative mt-3 flex items-baseline gap-1.5">
        <span className="text-3xl font-semibold tabular-nums tracking-tight text-steel-50 sm:text-4xl">{value}</span>
        {unit && <span className="text-sm text-steel-400">{unit}</span>}
      </p>
      {hint && <p className="relative mt-1 truncate text-xs text-steel-500">{hint}</p>}
    </div>
  );
}

/** Minutes per day, last 30 days: a single-series bar chart with a hover tooltip. */
function ActivityChart({ days }: { days: StatsDto["days"] }) {
  const total = days.reduce((s, d) => s + d.minutes, 0);
  const active = days.filter((d) => d.minutes > 0).length;
  const top = niceMax(Math.max(...days.map((d) => d.minutes), 0));
  const ticks = [top, top / 2, 0];
  const labelAt = new Set([0, Math.floor(days.length / 2), days.length - 1]);

  return (
    <section aria-labelledby="activity-heading" className="glass-card rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="activity-heading" className="text-lg font-semibold text-steel-50">
            Practice activity
          </h2>
          <p className="text-sm text-steel-400">Minutes per day · last 30 days</p>
        </div>
        <dl className="flex gap-6 text-right">
          <div>
            <dt className="text-xs text-steel-500">Total</dt>
            <dd className="text-lg font-semibold tabular-nums text-steel-50">{formatMinutes(total)}</dd>
          </div>
          <div>
            <dt className="text-xs text-steel-500">Active days</dt>
            <dd className="text-lg font-semibold tabular-nums text-steel-50">
              {active}
              <span className="text-sm font-normal text-steel-500">/{days.length}</span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="relative mt-6 pl-8">
        {/* Recessive grid with y labels */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2" style={{ top: `${(1 - t / top) * 100}%` }}>
              <span className="w-6 text-right text-[10px] tabular-nums text-steel-500">{t}</span>
              <span className={cn("h-px flex-1", t === 0 ? "bg-white/[0.12]" : "border-t border-dashed border-white/[0.06]")} />
            </div>
          ))}
        </div>

        <div className="relative flex h-40 items-end" role="img" aria-label={`Minutes practiced per day over the last 30 days: ${total} minutes on ${active} days`}>
          {days.map((d, i) => {
            const today = i === days.length - 1;
            return (
              <div key={d.date} className="group relative flex h-full flex-1 cursor-default items-end justify-center">
                <span className="absolute inset-0 rounded-md group-hover:bg-white/[0.03]" />
                {d.minutes > 0 && (
                  <span
                    className={cn(
                      "relative w-[min(14px,70%)] rounded-t-[4px] transition-colors duration-fast",
                      today ? "bg-ember-400" : "bg-ember-500/80 group-hover:bg-ember-400",
                    )}
                    style={{ height: `${Math.max(3, (d.minutes / top) * 100)}%` }}
                  />
                )}
                <span className="glass pointer-events-none absolute bottom-full z-10 mb-2 hidden whitespace-nowrap rounded-md px-2 py-1 text-xs text-steel-200 group-hover:block">
                  <span className="text-steel-400">{shortDate(d.date)}</span> · <span className="font-medium text-steel-50">{d.minutes} min</span>
                </span>
              </div>
            );
          })}
        </div>

        <div aria-hidden className="mt-2 flex text-[10px] text-steel-500">
          {days.map((d, i) => (
            <span key={d.date} className="relative flex-1">
              {labelAt.has(i) && (
                <span className={cn("absolute whitespace-nowrap", i === 0 ? "left-0" : i === days.length - 1 ? "right-0" : "left-1/2 -translate-x-1/2")}>
                  {i === days.length - 1 ? "Today" : shortDate(d.date)}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
      {total === 0 && <p className="mt-6 text-center text-sm text-steel-400">No practice in the last 30 days yet. Your bars will show up here.</p>}
    </section>
  );
}

function ProgressSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading progress">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="skeleton h-[124px] rounded-2xl" />
        ))}
      </div>
      <div className="skeleton h-72 rounded-2xl" />
      <div className="skeleton h-64 rounded-2xl" />
    </div>
  );
}

// ───────────────────────────── helpers ─────────────────────────────

function plural(n: number, word: string) {
  return n === 1 ? word : `${word}s`;
}

function formatMinutes(m: number) {
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

function splitMinutes(m: number): { value: string; unit: string } {
  if (m < 60) return { value: String(m), unit: "min" };
  const h = m / 60;
  return { value: h >= 10 ? String(Math.round(h)) : h.toFixed(1).replace(/\.0$/, ""), unit: "hours" };
}

function summary(stats: StatsDto, scenes: number) {
  if (stats.totalMinutes === 0) return "Your streaks, practice time and scenes will show up here after your first session.";
  return `${formatMinutes(stats.totalMinutes)} of shadowing across ${scenes} ${plural(scenes, "scene")}. Every line counts.`;
}

/** Round up to a friendly axis maximum (at least 10 minutes). */
function niceMax(v: number) {
  if (v <= 10) return 10;
  const step = v <= 30 ? 10 : v <= 120 ? 30 : 60;
  return Math.ceil(v / step) * step;
}

function shortDate(iso: string) {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function relativeDay(iso: string | null) {
  if (!iso) return "Never";
  const then = new Date(iso);
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(then)) / 86_400_000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return `${diff} days ago`;
  return then.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
