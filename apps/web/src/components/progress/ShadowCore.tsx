import type { Scene } from "@ishadow/shared";
import type { SceneProgressDto, StatsDto } from "@ishadow/shared/api";
import { motion, useReducedMotion } from "framer-motion";
import { Award, Clapperboard, Clock, Flame, Lock, Repeat, Trophy } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;
const DAY_MS = 86_400_000;
const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const fmtDay = (day: string, opts: Intl.DateTimeFormatOptions) => new Date(toMs(day)).toLocaleDateString(undefined, { timeZone: "UTC", ...opts });

/** HUD-style section label. */
function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-steel-500", className)}>{children}</p>;
}

/**
 * SHADOW CORE: the top of the Progress page as one training console instead of four
 * stat cards. Everything is drawn from data the app already tracks:
 * - core: the last 30 days as dial ticks (lit by minutes) around a completion ring;
 * - streak chain: the last 14 days as linked nodes, with current and record streak;
 * - instrument panel: total time, sessions, average session, this week vs last, 7-day meter;
 * - collection: completed scenes as poster frames, plus milestones.
 */
export function ShadowCore({ stats, progress, scenes }: { stats: StatsDto; progress: SceneProgressDto[]; scenes: Map<string, Scene> }) {
  const practiced = progress.filter((p) => scenes.has(p.sceneId));
  const completed = practiced
    .filter((p) => p.timesCompleted > 0)
    .sort((a, b) => (b.lastPracticedAt ?? "").localeCompare(a.lastPracticedAt ?? ""));

  return (
    <section aria-label="Shadow core: your training overview" className="glass-card relative overflow-hidden rounded-2xl">
      {/* One soft light source behind the core; everything else stays flat. */}
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-8 size-[420px] -translate-x-1/2 rounded-full bg-ember-500/[0.07] blur-3xl" />
      {/* Faint grid, like a monitor overlay. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35] [background-image:linear-gradient(theme(colors.white/3%)_1px,transparent_1px),linear-gradient(90deg,theme(colors.white/3%)_1px,transparent_1px)] [background-size:32px_32px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]"
      />

      <div className="relative flex items-center justify-between gap-4 border-b border-white/[0.05] px-5 py-3 sm:px-6">
        <p className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.24em] text-steel-300">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-ember-500/60 motion-reduce:hidden" />
            <span className="relative inline-flex size-1.5 rounded-full bg-ember-500" />
          </span>
          Shadow core
        </p>
        <Label className="hidden sm:block">Last 30 days</Label>
      </div>

      <div className="relative grid gap-px bg-white/[0.04] lg:grid-cols-[1fr_auto_1fr]">
        <Panel className="order-2 lg:order-1">
          <StreakChain stats={stats} />
        </Panel>
        <Panel className="order-1 flex justify-center lg:order-2 lg:px-10">
          <Core stats={stats} completed={completed.length} practiced={practiced.length} />
        </Panel>
        <Panel className="order-3">
          <Instruments stats={stats} />
        </Panel>
      </div>

      <div className="relative border-t border-white/[0.05] px-5 py-5 sm:px-6">
        <Collection completed={completed} scenes={scenes} stats={stats} />
      </div>
    </section>
  );
}

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("bg-night/80 px-5 py-6 sm:px-6", className)}>{children}</div>;
}

/* ───────────────────────────── core ───────────────────────────── */

const SIZE = 240;
const C = SIZE / 2;

function Core({ stats, completed, practiced }: { stats: StatsDto; completed: number; practiced: number }) {
  const reduce = useReducedMotion();
  const days = stats.days.slice(-30);
  const active = days.filter((d) => d.minutes > 0).length;
  const share = practiced ? completed / practiced : 0;

  // 30 ticks around the dial, oldest at 12 o'clock going clockwise; the last is today.
  const ticks = days.map((d, i) => {
    const a = (i / days.length) * Math.PI * 2 - Math.PI / 2;
    const lit = d.minutes > 0;
    const len = lit ? (d.minutes >= 15 ? 16 : d.minutes >= 5 ? 12 : 9) : 6;
    const r1 = 108;
    const r2 = r1 - len;
    return { d, x1: C + r1 * Math.cos(a), y1: C + r1 * Math.sin(a), x2: C + r2 * Math.cos(a), y2: C + r2 * Math.sin(a), lit };
  });

  const R = 76;
  const circ = 2 * Math.PI * R;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="size-full"
          role="img"
          aria-label={`Trained ${active} of the last 30 days. ${completed} of ${practiced} practiced scenes completed.`}
        >
          <defs>
            <linearGradient id="core-arc" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#FFC27A" />
              <stop offset="1" stopColor="#E86F0C" />
            </linearGradient>
          </defs>
          {/* Outer hairline */}
          <circle cx={C} cy={C} r={114} fill="none" stroke="rgba(255,255,255,0.05)" />
          {ticks.map((t, i) => (
            <motion.line
              key={t.d.date}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              strokeLinecap="round"
              strokeWidth={t.lit ? 3 : 2}
              stroke={t.lit ? "#FF8A1F" : "rgba(255,255,255,0.1)"}
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: t.lit ? (t.d.minutes >= 5 ? 1 : 0.6) : 1 }}
              transition={{ delay: 0.15 + i * 0.015, duration: 0.3 }}
            >
              <title>{`${fmtDay(t.d.date, { weekday: "short", month: "short", day: "numeric" })}: ${t.d.minutes ? `${t.d.minutes} min` : "no practice"}`}</title>
            </motion.line>
          ))}
          {/* Completion ring */}
          <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={6} />
          <motion.circle
            cx={C}
            cy={C}
            r={R}
            fill="none"
            stroke="url(#core-arc)"
            strokeWidth={6}
            strokeLinecap="round"
            strokeDasharray={circ}
            transform={`rotate(-90 ${C} ${C})`}
            initial={reduce ? false : { strokeDashoffset: circ }}
            animate={{ strokeDashoffset: circ * (1 - share) }}
            transition={{ duration: 1.2, ease: EASE, delay: 0.2 }}
          />
          <circle cx={C} cy={C} r={R - 14} fill="none" stroke="rgba(255,255,255,0.04)" />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="flex items-baseline">
            <span className="font-display text-6xl leading-none tracking-display text-steel-50">{active}</span>
            <span className="ml-1 font-mono text-sm text-steel-500">/30</span>
          </p>
          <Label className="mt-1.5 text-steel-400">Days trained</Label>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-5 text-xs text-steel-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-0.5 rounded-full bg-ember-500" aria-hidden /> Practice day
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border-2 border-ember-400" aria-hidden />
          <span>
            <span className="font-semibold tabular-nums text-steel-100">
              {completed}/{practiced}
            </span>{" "}
            scenes completed
          </span>
        </span>
      </div>
    </div>
  );
}

/* ───────────────────────────── streak chain ───────────────────────────── */

function StreakChain({ stats }: { stats: StatsDto }) {
  const reduce = useReducedMotion();
  const today = stats.days.at(-1)?.date ?? toDay(Date.now());
  const byDay = new Map((stats.activeDays ?? stats.days).map((d) => [d.date, d.minutes]));
  const chain = Array.from({ length: 14 }, (_, i) => {
    const date = toDay(toMs(today) - (13 - i) * DAY_MS);
    return { date, on: (byDay.get(date) ?? 0) > 0 };
  });
  const record = stats.longestStreak;
  const toRecord = Math.max(0, record - stats.currentStreak);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <Label>Streak chain</Label>
        <Flame className={cn("size-4", stats.currentStreak > 0 ? "text-ember-500" : "text-steel-600")} aria-hidden />
      </div>
      <p className="mt-3 flex items-baseline gap-2">
        <span className="font-display text-5xl leading-none tracking-display text-steel-50">{stats.currentStreak}</span>
        <span className="text-sm text-steel-400">{stats.currentStreak === 1 ? "day" : "days"} unbroken</span>
      </p>
      <p className="mt-1 text-xs text-steel-500">
        Record <span className="font-semibold tabular-nums text-steel-200">{record}</span>
        {stats.currentStreak > 0 && toRecord > 0 && <> · {toRecord} to beat it</>}
        {stats.currentStreak > 0 && toRecord === 0 && record > 0 && <> · you&apos;re on your best run</>}
      </p>

      <div className="mt-auto pt-6">
        <ol className="flex items-center" aria-label="Last 14 days">
          {chain.map((n, i) => {
            const linked = i > 0 && n.on && chain[i - 1]!.on;
            const isToday = n.date === today;
            return (
              <li key={n.date} className="flex flex-1 items-center last:flex-none" aria-label={`${fmtDay(n.date, { weekday: "long", month: "short", day: "numeric" })}: ${n.on ? "practiced" : "no practice"}`}>
                {i > 0 && <span aria-hidden className={cn("h-px flex-1", linked ? "bg-ember-500/70" : "bg-white/[0.08]")} />}
                <motion.span
                  aria-hidden
                  initial={reduce ? false : { scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.1 + i * 0.03, duration: 0.3, ease: EASE }}
                  className={cn(
                    "relative size-3 shrink-0 rounded-full",
                    n.on ? "bg-ember-500 shadow-[0_0_10px_-1px_theme(colors.ember.500/70%)]" : "border border-white/[0.14] bg-night",
                    isToday && "ring-2 ring-steel-200/80 ring-offset-2 ring-offset-night",
                  )}
                />
              </li>
            );
          })}
        </ol>
        <div className="mt-2 flex justify-between font-mono text-[10px] uppercase tracking-wider text-steel-600" aria-hidden>
          <span>{fmtDay(chain[0]!.date, { month: "short", day: "numeric" })}</span>
          <span>Today</span>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── instruments ───────────────────────────── */

function Instruments({ stats }: { stats: StatsDto }) {
  const reduce = useReducedMotion();
  const week = stats.days.slice(-7);
  const prev = stats.days.slice(-14, -7);
  const thisWeek = week.reduce((s, d) => s + d.minutes, 0);
  const lastWeek = prev.reduce((s, d) => s + d.minutes, 0);
  const delta = thisWeek - lastWeek;
  const avg = stats.sessionsCount ? Math.round(stats.totalMinutes / stats.sessionsCount) : 0;
  const max = Math.max(10, ...week.map((d) => d.minutes));
  const SEGMENTS = 8;
  const hours = Math.floor(stats.totalMinutes / 60);
  const mins = stats.totalMinutes % 60;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <Label>Practice time</Label>
        <Clock className="size-4 text-steel-500" aria-hidden />
      </div>
      <p className="mt-3 flex items-baseline gap-1.5 font-display leading-none tracking-display text-steel-50">
        {hours > 0 && (
          <>
            <span className="text-5xl">{hours}</span>
            <span className="mr-2 font-mono text-sm text-steel-500">H</span>
          </>
        )}
        <span className="text-5xl">{mins}</span>
        <span className="font-mono text-sm text-steel-500">MIN</span>
      </p>

      <dl className="mt-4 grid grid-cols-3 divide-x divide-white/[0.06] rounded-xl border border-white/[0.06] bg-white/[0.02]">
        <Readout label="Sessions" value={stats.sessionsCount} />
        <Readout label="Avg" value={`${avg}m`} />
        <Readout
          label="This wk"
          value={`${thisWeek}m`}
          hint={delta === 0 ? "same as last week" : `${delta > 0 ? "+" : "−"}${Math.abs(delta)}m vs last week`}
          tone={delta > 0 ? "up" : delta < 0 ? "down" : undefined}
        />
      </dl>

      <div className="mt-auto pt-5">
        <div className="flex h-16 items-end justify-between gap-1.5" role="img" aria-label={`Last 7 days: ${week.map((d) => `${d.minutes} min`).join(", ")}`}>
          {week.map((d, i) => {
            const lit = Math.ceil((d.minutes / max) * SEGMENTS);
            return (
              <div key={d.date} className="flex h-full flex-1 flex-col-reverse gap-[3px]" title={`${fmtDay(d.date, { weekday: "short" })}: ${d.minutes} min`}>
                {Array.from({ length: SEGMENTS }, (_, s) => (
                  <motion.span
                    key={s}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 + i * 0.04 + s * 0.02 }}
                    className={cn("h-full rounded-[2px]", s < lit ? (s >= SEGMENTS - 2 ? "bg-ember-300" : "bg-ember-500") : "bg-white/[0.05]")}
                  />
                ))}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex justify-between font-mono text-[10px] uppercase tracking-wider text-steel-600" aria-hidden>
          {week.map((d) => (
            <span key={d.date} className="flex-1 text-center">
              {fmtDay(d.date, { weekday: "narrow" })}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Readout({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: "up" | "down" }) {
  return (
    <div className="px-3 py-2.5" title={hint}>
      <dt className="font-mono text-[10px] uppercase tracking-wider text-steel-500">{label}</dt>
      <dd className={cn("mt-0.5 text-lg font-semibold tabular-nums", tone === "up" ? "text-moss" : "text-steel-50")}>
        {value}
        {hint && <span className="sr-only">, {hint}</span>}
      </dd>
    </div>
  );
}

/* ───────────────────────────── collection ───────────────────────────── */

const MILESTONES = [
  { id: "first", label: "First take", hint: "Complete a scene", Icon: Clapperboard, value: (s: StatsDto) => s.scenesCompleted, goal: 1 },
  { id: "five", label: "Collector", hint: "Complete 5 scenes", Icon: Trophy, value: (s: StatsDto) => s.scenesCompleted, goal: 5 },
  { id: "week", label: "Unbroken week", hint: "7-day streak", Icon: Flame, value: (s: StatsDto) => s.longestStreak, goal: 7 },
  { id: "ten", label: "Regular", hint: "10 sessions", Icon: Repeat, value: (s: StatsDto) => s.sessionsCount, goal: 10 },
  { id: "hour", label: "Screen time", hint: "60 minutes practiced", Icon: Award, value: (s: StatsDto) => s.totalMinutes, goal: 60 },
];

function Collection({ completed, scenes, stats }: { completed: SceneProgressDto[]; scenes: Map<string, Scene>; stats: StatsDto }) {
  const frames = completed.slice(0, 8);
  const empty = Math.max(0, 4 - frames.length);

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <div className="flex items-center justify-between">
          <Label>Collected scenes · {completed.length}</Label>
        </div>
        <ul className="scrollbar-thin -mx-1 mt-3 flex gap-3 overflow-x-auto px-1 pb-1">
          {frames.map((p) => {
            const scene = scenes.get(p.sceneId)!;
            return (
              <li key={p.sceneId} className="shrink-0">
                <Link
                  to={`/scene/${scene.slug}`}
                  className="group block w-36 rounded-lg focus-visible:ring-offset-0"
                  title={`${scene.title} · completed ${p.timesCompleted}×`}
                >
                  <span className="relative block overflow-hidden rounded-lg ring-1 ring-white/[0.08] transition-[box-shadow] duration-base group-hover:ring-ember-500/50">
                    <img src={scene.posterUrl} alt="" loading="lazy" className="aspect-video w-full object-cover transition-transform duration-slow group-hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-transparent" aria-hidden />
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-void/70 px-1.5 font-mono text-[10px] font-semibold text-moss backdrop-blur">
                      ✓ {p.timesCompleted}×
                    </span>
                  </span>
                  <span className="mt-1.5 block truncate text-xs font-medium text-steel-200 group-hover:text-steel-50">{scene.title}</span>
                </Link>
              </li>
            );
          })}
          {Array.from({ length: empty }, (_, i) => (
            <li key={`empty-${i}`} className="shrink-0" aria-hidden>
              <span className="grid aspect-video w-36 place-items-center rounded-lg border border-dashed border-white/[0.08] text-steel-600">
                <Clapperboard className="size-4" />
              </span>
              <span className="mt-1.5 block text-xs text-steel-600">{i === 0 && frames.length === 0 ? "Complete a scene" : " "}</span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <Label>Milestones</Label>
        <ul className="mt-3 flex flex-wrap gap-2 xl:max-w-[340px]">
          {MILESTONES.map(({ id, label, hint, Icon, value, goal }) => {
            const v = value(stats);
            const done = v >= goal;
            return (
              <li
                key={id}
                title={done ? `${label}: unlocked` : `${hint} (${Math.min(v, goal)}/${goal})`}
                className={cn(
                  "flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs",
                  done ? "border-ember-500/30 bg-ember-500/[0.08] text-steel-100" : "border-white/[0.06] bg-white/[0.02] text-steel-500",
                )}
              >
                <span className={cn("grid size-6 place-items-center rounded-full", done ? "bg-ember-500 text-void" : "bg-white/[0.05] text-steel-600")}>
                  {done ? <Icon className="size-3.5" aria-hidden /> : <Lock className="size-3" aria-hidden />}
                </span>
                <span className="font-medium">{label}</span>
                {!done && (
                  <span className="font-mono tabular-nums text-steel-600">
                    {Math.min(v, goal)}/{goal}
                  </span>
                )}
                <span className="sr-only">{done ? "unlocked" : `locked, ${hint}`}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
