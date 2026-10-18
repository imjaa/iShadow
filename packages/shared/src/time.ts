/** Round to milliseconds to avoid float noise in timings. */
export const roundMs = (sec: number): number => Math.round(sec * 1000) / 1000;

export const clamp = (v: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, v));

const TS_RE = /^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/;

/**
 * Parse a subtitle timestamp into seconds.
 * Accepts `hh:mm:ss.mmm`, `mm:ss.mmm` and SRT-style `hh:mm:ss,mmm`.
 * Returns `null` when the input is not a valid timestamp.
 */
export function parseTimestamp(input: string): number | null {
  const m = TS_RE.exec(input.trim());
  if (!m) return null;
  const [, h, mm, ss, frac] = m;
  const minutes = Number(mm);
  const seconds = Number(ss);
  if (seconds >= 60 || (h !== undefined && minutes >= 60)) return null;
  const ms = frac ? Number(frac.padEnd(3, "0")) : 0;
  return roundMs(Number(h ?? 0) * 3600 + minutes * 60 + seconds + ms / 1000);
}

/** Format seconds as `m:ss` (or `h:mm:ss` past an hour) for UI display. */
export function formatTime(totalSec: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(totalSec) ? totalSec : 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}
