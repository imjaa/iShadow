/**
 * Pure date/streak helpers (no I/O), unit-tested in streak.test.ts.
 * Days are "YYYY-MM-DD" strings in the user's local calendar.
 */

const DAY_MS = 86_400_000;

/** The user's local calendar day for an instant. `tzOffsetMin` is Date.getTimezoneOffset() (UTC−local, minutes). */
export function localDay(at: Date, tzOffsetMin: number): string {
  return new Date(at.getTime() - tzOffsetMin * 60_000).toISOString().slice(0, 10);
}

/** Midnight UTC of a "YYYY-MM-DD" day; that's how DailyStreak.date (a DATE column) is stored. */
export function dayToDate(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export function dateToDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  return dateToDay(new Date(dayToDate(day).getTime() + n * DAY_MS));
}

/** Minutes credited to the streak for a session (any practice counts as at least one minute). */
export function sessionMinutes(durationSec: number): number {
  return Math.max(1, Math.ceil(durationSec / 60));
}

/**
 * Current and longest streak from the set of days with practice.
 * The current streak stays alive through `today` if the user practiced yesterday
 * (they still have today to keep it going).
 */
export function computeStreaks(practicedDays: Iterable<string>, today: string): { current: number; longest: number } {
  const days = new Set(practicedDays);
  if (days.size === 0) return { current: 0, longest: 0 };

  let longest = 0;
  for (const day of days) {
    if (days.has(addDays(day, -1))) continue; // not the start of a run
    let len = 1;
    while (days.has(addDays(day, len))) len++;
    longest = Math.max(longest, len);
  }

  let start = days.has(today) ? today : addDays(today, -1);
  let current = 0;
  while (days.has(start)) {
    current++;
    start = addDays(start, -1);
  }
  return { current, longest };
}

/** Sorted, de-duplicated union of line indexes. */
export function mergeLines(a: readonly number[], b: readonly number[]): number[] {
  return [...new Set([...a, ...b])].sort((x, y) => x - y);
}
