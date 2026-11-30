import type { StatsDto } from "@ishadow/shared/api";
import { motion, useReducedMotion } from "framer-motion";
import { Activity } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;
const CHART_H = 176; // px

/** Round up to a friendly axis maximum (at least 10 minutes). */
function niceMax(v: number) {
  if (v <= 10) return 10;
  const step = v <= 30 ? 10 : v <= 120 ? 30 : 60;
  return Math.ceil(v / step) * step;
}

function shortDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, opts);
}

const fmtMinutes = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);

/**
 * Practice activity (minutes per day, last 30 days) as an energy waveform:
 * - each practice day is a glowing 3D-style bar whose glow grows with its minutes;
 * - a thin line links the tops of practice days, with a slow pulse travelling along it;
 * - the card's ambient glow brightens with the month's total practice time;
 * - hovering a day shows a HUD tooltip and a scan line.
 * Motion is short and slow, and is skipped with prefers-reduced-motion.
 */
export function EnergyWaveform({ days }: { days: StatsDto["days"] }) {
  const reduce = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);

  // The pulse line is drawn in real pixels (a stretched viewBox breaks the dash length).
  const plot = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = plot.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const total = days.reduce((s, d) => s + d.minutes, 0);
  const active = days.filter((d) => d.minutes > 0).length;
  const peak = Math.max(0, ...days.map((d) => d.minutes));
  const avg = active ? Math.round(total / active) : 0;
  const top = niceMax(peak);
  const n = days.length;

  // 0..1: how "charged" the month is (≈ 5 hours fills it).
  const charge = Math.min(1, total / 300);

  // Pulse path through the tops of practice days, in pixels.
  const points = days
    .map((d, i) => ({ d, x: ((i + 0.5) / n) * width, y: CHART_H - (d.minutes / top) * CHART_H }))
    .filter((p) => p.d.minutes > 0);
  const path = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");

  const hovered = hover === null ? null : days[hover];

  return (
    <section aria-labelledby="activity-heading" className="glass-card relative overflow-hidden rounded-2xl p-5 sm:p-6">
      {/* Ambient glow: brighter the more you practiced this month. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-[radial-gradient(ellipse_60%_70%_at_50%_100%,theme(colors.ember.500/30%),transparent_70%)] transition-opacity duration-slow"
        style={{ opacity: 0.15 + charge * 0.85 }}
      />

      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-steel-500">
            <Activity className="size-3.5 text-ember-500" aria-hidden /> Practice energy
          </p>
          <h2 id="activity-heading" className="mt-1 text-lg font-semibold text-steel-50">
            Practice activity
          </h2>
          <p className="text-sm text-steel-400">Minutes per day · last 30 days</p>
        </div>
        <dl className="flex gap-6 text-right">
          <Readout label="Total" value={fmtMinutes(total)} />
          <Readout
            label="Active days"
            value={
              <>
                {active}
                <span className="text-sm font-normal text-steel-500">/{n}</span>
              </>
            }
          />
          <Readout label="Peak" value={`${peak} min`} className="hidden sm:block" />
        </dl>
      </div>

      <div className="relative mt-7 pl-8">
        {/* Recessive y grid */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0" style={{ height: CHART_H }}>
          {[top, top / 2, 0].map((t) => (
            <div key={t} className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2" style={{ top: `${(1 - t / top) * 100}%` }}>
              <span className="w-6 text-right font-mono text-[10px] tabular-nums text-steel-600">{t}</span>
              <span className={cn("h-px flex-1", t === 0 ? "bg-gradient-to-r from-ember-500/40 via-ember-500/20 to-transparent" : "border-t border-dashed border-white/[0.05]")} />
            </div>
          ))}
        </div>

        <div
          ref={plot}
          className="relative"
          style={{ height: CHART_H }}
          role="img"
          aria-label={`Minutes practiced per day over the last 30 days: ${total} minutes on ${active} days, peak ${peak} minutes.`}
          onMouseLeave={() => setHover(null)}
        >
          {/* Pulse line linking practice days */}
          {points.length > 1 && width > 0 && (
            <svg aria-hidden width={width} height={CHART_H} viewBox={`0 0 ${width} ${CHART_H}`} className="pointer-events-none absolute inset-0 overflow-visible">
              <path d={path} fill="none" stroke="rgba(255,138,31,0.28)" strokeWidth={1} strokeLinejoin="round" />
              {!reduce && (
                <path
                  d={path}
                  pathLength={100}
                  fill="none"
                  stroke="#FFC27A"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="energy-pulse"
                  style={{ filter: "drop-shadow(0 0 4px #FF8A1F)" }}
                />
              )}
            </svg>
          )}

          <div className="absolute inset-0 flex items-end">
            {days.map((d, i) => {
              const today = i === n - 1;
              const h = (d.minutes / top) * 100;
              const k = d.minutes / Math.max(top, 1); // 0..1 intensity
              const isHover = hover === i;
              return (
                <div
                  key={d.date}
                  className="relative flex h-full flex-1 cursor-default items-end justify-center"
                  onMouseEnter={() => setHover(i)}
                >
                  {/* hover scan line */}
                  {isHover && <span aria-hidden className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-steel-300/30 to-transparent" />}

                  {d.minutes > 0 ? (
                    <>
                      {/* floor glow: grows with minutes */}
                      <span
                        aria-hidden
                        className="absolute -bottom-1.5 left-1/2 h-3 -translate-x-1/2 rounded-full bg-ember-500 blur-md"
                        style={{ width: `${40 + k * 80}%`, opacity: 0.25 + k * 0.55 }}
                      />
                      <motion.span
                        aria-hidden
                        className="relative block w-[min(12px,56%)] origin-bottom"
                        style={{ height: `${Math.max(4, h)}%` }}
                        initial={reduce ? false : { scaleY: 0, opacity: 0 }}
                        animate={{ scaleY: 1, opacity: 1 }}
                        transition={{ duration: 0.7, ease: EASE, delay: 0.1 + i * 0.018 }}
                      >
                        <Bar intensity={k} active={isHover || today} />
                      </motion.span>
                    </>
                  ) : (
                    /* dormant node */
                    <span aria-hidden className={cn("mb-[-2px] size-1 rounded-full", isHover ? "bg-steel-400" : "bg-white/[0.12]")} />
                  )}

                </div>
              );
            })}
          </div>

          {/* HUD tooltip */}
          {hovered && hover !== null && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full"
              style={{
                left: `${((hover + 0.5) / n) * 100}%`,
                top: `${Math.min(100 - 6, 100 - (hovered.minutes / top) * 100) - 4}%`,
              }}
            >
              <div className="relative whitespace-nowrap rounded-lg border border-ember-500/25 bg-void/90 px-3 py-2 shadow-[0_8px_30px_-8px_rgba(0,0,0,0.8),0_0_20px_-8px_theme(colors.ember.500/50%)] backdrop-blur-md">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-steel-500">
                  {hover === n - 1 ? "Today" : shortDate(hovered.date, { weekday: "short", month: "short", day: "numeric" })}
                </p>
                <p className="mt-0.5 flex items-baseline gap-1">
                  <span className={cn("text-lg font-semibold tabular-nums", hovered.minutes ? "text-steel-50" : "text-steel-500")}>{hovered.minutes}</span>
                  <span className="text-xs text-steel-400">min</span>
                  {hovered.minutes > 0 && hovered.minutes === peak && <span className="ml-1.5 rounded bg-ember-500/15 px-1 font-mono text-[9px] uppercase tracking-wider text-ember-400">Peak</span>}
                </p>
                {hovered.minutes > 0 && avg > 0 && hovered.minutes !== peak && (
                  <p className="text-[11px] text-steel-500">
                    {hovered.minutes >= avg ? `+${hovered.minutes - avg}` : `−${avg - hovered.minutes}`} vs your avg day
                  </p>
                )}
                {hovered.minutes === 0 && <p className="text-[11px] text-steel-500">No practice</p>}
              </div>
            </div>
          )}
        </div>

        {/* x labels */}
        <div aria-hidden className="mt-3 flex font-mono text-[10px] uppercase tracking-wider text-steel-600">
          {days.map((d, i) => (
            <span key={d.date} className="relative flex-1">
              {(i === 0 || i === Math.floor(n / 2) || i === n - 1) && (
                <span className={cn("absolute whitespace-nowrap", i === 0 ? "left-0" : i === n - 1 ? "right-0" : "left-1/2 -translate-x-1/2")}>
                  {i === n - 1 ? "Today" : shortDate(d.date)}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {total === 0 && <p className="relative mt-8 text-center text-sm text-steel-400">No practice in the last 30 days yet. Your energy will show up here.</p>}
    </section>
  );
}

/** One 3D-style bar: a lit front face, a darker side face and a bright top cap. Glow scales with intensity. */
function Bar({ intensity, active }: { intensity: number; active: boolean }) {
  const glow = 6 + intensity * 18;
  return (
    <>
      {/* side face (depth to the right) */}
      <span aria-hidden className="absolute -right-[4px] bottom-0 top-[2px] w-[4px] origin-bottom-left skew-y-[-45deg] bg-gradient-to-b from-ember-600 to-ember-700/80" />
      {/* front face */}
      <span
        aria-hidden
        className={cn("absolute inset-0 rounded-t-[1px] bg-gradient-to-b transition-[filter] duration-fast", active ? "from-ember-300 via-ember-400 to-ember-600 brightness-110" : "from-ember-400 via-ember-500 to-ember-600/90")}
        style={{ boxShadow: `0 0 ${glow}px -2px rgba(255,138,31,${0.35 + intensity * 0.45})` }}
      />
      {/* top cap */}
      <span aria-hidden className="absolute -top-[4px] left-[2px] right-[-2px] h-[4px] skew-x-[-45deg] bg-ember-300" />
      {/* inner highlight */}
      <span aria-hidden className="absolute inset-y-0 left-0 w-px bg-white/30" />
    </>
  );
}

function Readout({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-steel-500">{label}</dt>
      <dd className="text-lg font-semibold tabular-nums text-steel-50">{value}</dd>
    </div>
  );
}
