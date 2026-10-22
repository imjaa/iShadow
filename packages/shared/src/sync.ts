import type { CueLine, CueWord } from "./types";
import { clamp } from "./time";

interface Timed {
  start: number;
  end: number;
}

/** Binary search: index of the last item with `start <= t`, or -1. Items must be sorted by start. */
export function findLastStartedIndex(items: readonly Timed[], t: number): number {
  let lo = 0;
  let hi = items.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (items[mid]!.start <= t) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

/** How many earlier cues to check when cues overlap. */
const OVERLAP_LOOKBACK = 3;

/**
 * Index of the cue being spoken at time `t` (`start <= t < end`), or -1 in a gap.
 * When cues overlap, the most recently started active cue wins. O(log n).
 */
export function findActiveCueIndex(cues: readonly CueLine[], t: number): number {
  const last = findLastStartedIndex(cues, t);
  for (let j = last; j >= 0 && j >= last - OVERLAP_LOOKBACK; j--) {
    if (t < cues[j]!.end) return j;
  }
  return -1;
}

/**
 * The cue the user is "on": the active cue, or the most recent cue in a gap.
 * Before the first cue it returns 0 (or -1 if there are no cues).
 * Use it for navigation, loop targets and keeping the panel scrolled.
 */
export function findCurrentCueIndex(cues: readonly CueLine[], t: number): number {
  if (cues.length === 0) return -1;
  const active = findActiveCueIndex(cues, t);
  if (active >= 0) return active;
  return Math.max(0, findLastStartedIndex(cues, t));
}

/** Index of the word being spoken at `t`, or -1 between words or outside the line. */
export function findActiveWordIndex(words: readonly CueWord[], t: number): number {
  const i = findLastStartedIndex(words, t);
  return i >= 0 && t < words[i]!.end ? i : -1;
}

export type TimedStatus = "past" | "active" | "upcoming";

/** Status of a cue or word relative to time `t`. */
export function getTimedStatus(item: Timed, t: number): TimedStatus {
  if (t >= item.end) return "past";
  if (t >= item.start) return "active";
  return "upcoming";
}

/** Progress 0..1 through a cue or word (useful for karaoke fill). */
export function getProgress(item: Timed, t: number): number {
  const span = item.end - item.start;
  if (span <= 0) return t >= item.start ? 1 : 0;
  return clamp((t - item.start) / span, 0, 1);
}

/** Small tolerance so "seek to start of line" doesn't count as being before it. */
const EPS = 0.05;

/** Index of the next cue starting after `t`, or -1 at the end. */
export function getNextCueIndex(cues: readonly CueLine[], t: number): number {
  const i = findLastStartedIndex(cues, t + EPS) + 1;
  return i < cues.length ? i : -1;
}

/**
 * "Previous line" with music-player semantics: if more than `restartAfterSec`
 * have passed in the current line, restart it, otherwise go to the one before.
 */
export function getPrevCueIndex(cues: readonly CueLine[], t: number, restartAfterSec = 1): number {
  const current = findCurrentCueIndex(cues, t);
  if (current < 0) return -1;
  const cue = cues[current]!;
  if (t >= cue.start && t - cue.start > restartAfterSec) return current;
  return Math.max(0, current - 1);
}
