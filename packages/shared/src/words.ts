import type { CueLine, CueWord } from "./types";
import { roundMs } from "./time";

/** Letters + digits count as weight; punctuation doesn't add speaking time. */
const wordWeight = (word: string): number =>
  Math.max(1, (word.match(/[\p{L}\p{N}]/gu) ?? []).length);

export const splitWords = (text: string): string[] => text.split(/\s+/).filter(Boolean);

/**
 * Spread `[start, end]` across `words`, proportionally to each word's
 * character count. The last word always ends exactly at `end`.
 */
export function distributeWords(words: string[], start: number, end: number): CueWord[] {
  if (words.length === 0) return [];
  const span = Math.max(0, end - start);
  const weights = words.map(wordWeight);
  const total = weights.reduce((a, b) => a + b, 0);

  let cursor = start;
  return words.map((text, i) => {
    const wStart = cursor;
    const isLast = i === words.length - 1;
    cursor = isLast ? end : cursor + (span * weights[i]!) / total;
    return { text, start: roundMs(wStart), end: roundMs(cursor) };
  });
}

/** Estimate word timings for a line of text spoken between `start` and `end`. */
export function estimateWordTimings(text: string, start: number, end: number): CueWord[] {
  return distributeWords(splitWords(text), start, end);
}

/** Return cues where every cue has `words`, estimating the missing ones. */
export function ensureWordTimings(cues: CueLine[]): CueLine[] {
  return cues.map((cue) =>
    cue.words && cue.words.length > 0
      ? cue
      : { ...cue, words: estimateWordTimings(cue.text, cue.start, cue.end) },
  );
}
