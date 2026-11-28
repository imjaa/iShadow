import type { StatsDto } from "@ishadow/shared/api";
import { ChevronLeft, ChevronRight, Flame } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Cell size and gap (px). The number of weeks shown is however many fit the card. */
const CELL = 16;
const GAP = 5;
const LABEL_COL = 36;
const MIN_WEEKS = 10;
const MAX_WEEKS = 53;
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DAY_MS = 86_400_000;

// Days are "YYYY-MM-DD" in the user's calendar; do the math in UTC so DST never shifts a day.
const toMs = (day: string) => Date.parse(`${day}T00:00:00Z`);
const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const addDays = (day: string, n: number) => toDay(toMs(day) + n * DAY_MS);
/** 0 = Monday … 6 = Sunday */
const weekday = (day: string) => (new Date(toMs(day)).getUTCDay() + 6) % 7;
const monthKey = (day: string) => day.slice(0, 7); // "YYYY-MM"
const lastOfMonth = (key: string) => {
  const [y = 1970, m = 1] = key.split("-").map(Number);
  return toDay(Date.UTC(y, m, 0));
};
const shiftMonth = (key: string, n: number) => {
  const [y = 1970, m = 1] = key.split("-").map(Number);
  return toDay(Date.UTC(y, m - 1 + n, 1)).slice(0, 7);
};
const fmt = (day: string, opts: Intl.DateTimeFormatOptions) => new Date(toMs(day)).toLocaleDateString(undefined, { timeZone: "UTC", ...opts });

function level(minutes: number) {
  if (minutes <= 0) return 0;
  if (minutes < 5) return 1;
  if (minutes < 15) return 2;
  return 3;
}
const LEVEL_CLS = [
  "",
  "bg-ember-500/45",
  "bg-ember-500/75",
  "bg-ember-500 shadow-[0_0_8px_-2px_theme(colors.ember.500/70%)]",
] as const;

/**
 * GitHub-style practice calendar: one row per weekday, one column per week, a cell
 * per day shaded by minutes practiced. Arrows page by month; the selected month's
 * days are slightly lighter so it stands out in the window.
 */
export function StreakTracker({ stats }: { stats: StatsDto }) {
  // "Today" as the server saw it (last entry of the 30-day series, already in the user's timezone).
  const today = stats.days[stats.days.length - 1]?.date ?? toDay(Date.now());
  const minutesByDay = useMemo(() => new Map((stats.activeDays ?? stats.days).map((d) => [d.date, d.minutes])), [stats]);

  const currentMonth = monthKey(today);
  const firstActive = stats.activeDays?.find((d) => d.minutes > 0)?.date;
  // Allow paging back to the first practice, and at least a year.
  const minMonth = [firstActive ? monthKey(firstActive) : currentMonth, shiftMonth(currentMonth, -11)].sort()[0]!;
  const [month, setMonth] = useState(currentMonth);

  // Fit as many week columns as the card is wide.
  const wrap = useRef<HTMLDivElement>(null);
  const [weekCount, setWeekCount] = useState(26);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const fit = () => {
      const n = Math.floor((el.clientWidth - LABEL_COL + GAP) / (CELL + GAP));
      setWeekCount(Math.max(MIN_WEEKS, Math.min(MAX_WEEKS, n)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { weeks, monthLabels } = useMemo(() => {
    const anchor = month === currentMonth ? today : lastOfMonth(month);
    const end = addDays(anchor, 6 - weekday(anchor)); // Sunday of the anchor's week
    const start = addDays(end, -(weekCount * 7 - 1)); // a Monday
    const weeks = Array.from({ length: weekCount }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
    // Label a column when it holds the 1st of a month (and the first column).
    const monthLabels = weeks.map((col, w) => {
      const first = col.find((day) => day.endsWith("-01"));
      if (first) return fmt(first, { month: "short" });
      return w === 0 ? fmt(col[0]!, { month: "short" }) : "";
    });
    return { weeks, monthLabels };
  }, [month, currentMonth, today, weekCount]);

  const inMonth = (day: string) => monthKey(day) === month;
  const activeInMonth = weeks.flat().filter((d) => inMonth(d) && (minutesByDay.get(d) ?? 0) > 0).length;
  const minutesInMonth = weeks.flat().reduce((s, d) => s + (inMonth(d) ? minutesByDay.get(d) ?? 0 : 0), 0);
  const monthName = fmt(`${month}-01`, { month: "long", year: "numeric" });

  return (
    <section
      aria-labelledby="streak-heading"
      className="glass-card relative overflow-hidden rounded-2xl border-ember-500/35 p-5 shadow-[0_0_0_1px_theme(colors.ember.500/8%),0_20px_60px_-30px_theme(colors.ember.500/45%)] sm:p-6"
    >
      <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 size-64 rounded-full bg-ember-500/10 blur-3xl" />

      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-ember-500/15 text-ember-400 ring-1 ring-ember-500/25">
            <Flame className="size-5" aria-hidden />
          </span>
          <div>
            <h2 id="streak-heading" className="text-lg font-semibold text-steel-50">
              Streak tracker
            </h2>
            <p className="text-sm text-steel-400">
              {stats.currentStreak > 0 ? `${stats.currentStreak}-day streak. Practice today to keep it alive.` : "Keep practicing to build your streak!"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1" role="group" aria-label="Month">
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, -1))}
            disabled={month <= minMonth}
            aria-label="Previous month"
            className="grid size-9 place-items-center rounded-lg text-steel-300 transition-colors hover:bg-white/[0.06] hover:text-steel-50 disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <span aria-live="polite" className="min-w-[7.5rem] text-center text-sm font-medium tabular-nums text-steel-100">
            {monthName}
          </span>
          <button
            type="button"
            onClick={() => setMonth((m) => shiftMonth(m, 1))}
            disabled={month >= currentMonth}
            aria-label="Next month"
            className="grid size-9 place-items-center rounded-lg text-steel-300 transition-colors hover:bg-white/[0.06] hover:text-steel-50 disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div ref={wrap} className="relative mt-5">
        <div
          role="img"
          aria-label={`Practice calendar for ${monthName}: ${activeInMonth} ${activeInMonth === 1 ? "day" : "days"} practiced, ${minutesInMonth} minutes.`}
          className="grid justify-between"
          style={{ gap: GAP, gridTemplateColumns: `${LABEL_COL}px repeat(${weekCount}, ${CELL}px)`, gridAutoRows: `${CELL}px` }}
        >
          {/* month labels */}
          <span aria-hidden />
          {monthLabels.map((label, w) => (
            // Labels may run past their narrow column; the next ones are weeks away.
            <span key={`m${w}`} aria-hidden className="self-end whitespace-nowrap text-[11px] leading-none text-steel-500">
              {label}
            </span>
          ))}

          {WEEKDAYS.map((name, d) => (
            <Row key={name} name={name}>
              {weeks.map((col) => {
                const day = col[d]!;
                const future = day > today;
                const minutes = minutesByDay.get(day) ?? 0;
                const lv = level(minutes);
                return (
                  <span key={day} aria-hidden className="group relative">
                    <span
                      className={cn(
                        "absolute inset-0 rounded-[3px] transition-transform duration-fast group-hover:scale-110",
                        future
                          ? "ring-1 ring-inset ring-white/[0.04]"
                          : lv
                            ? LEVEL_CLS[lv]
                            : inMonth(day)
                              ? "bg-white/[0.1]"
                              : "bg-white/[0.04]",
                        day === today && "ring-1 ring-steel-200 ring-offset-1 ring-offset-night",
                      )}
                    />
                    {!future && (
                      <span className="glass pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-xs text-steel-200 group-hover:block">
                        <span className="text-steel-400">{fmt(day, { weekday: "short", month: "short", day: "numeric" })}</span> ·{" "}
                        <span className="font-medium text-steel-50">{minutes ? `${minutes} min` : "No practice"}</span>
                      </span>
                    )}
                  </span>
                );
              })}
            </Row>
          ))}
        </div>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-steel-400">
        <p>
          <span className="font-semibold text-steel-100">{activeInMonth}</span> {activeInMonth === 1 ? "day" : "days"} practiced in{" "}
          {fmt(`${month}-01`, { month: "long" })}
          <span className="text-steel-600"> · </span>
          <span className="font-semibold text-steel-100">{minutesInMonth}</span> min
        </p>
        <div className="flex items-center gap-1.5" aria-hidden>
          <span>Less</span>
          {["bg-white/[0.1]", LEVEL_CLS[1], LEVEL_CLS[2], LEVEL_CLS[3]].map((c) => (
            <span key={c} className={cn("size-3 rounded-[3px]", c)} />
          ))}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}

function Row({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <>
      <span aria-hidden className="flex items-center text-[11px] leading-none text-steel-400">
        {name}
      </span>
      {children}
    </>
  );
}
