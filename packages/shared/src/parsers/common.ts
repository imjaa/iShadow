import type { CueLine } from "../types";

export interface ParseOptions {
  /** Estimate word timings for cues without inline timestamps. Default `true`. */
  estimateWords?: boolean;
}

export class SubtitleParseError extends Error {
  override name = "SubtitleParseError";
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  lrm: "",
  rlm: "",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === "#") {
      const code =
        body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[body.toLowerCase()] ?? match;
  });
}

export const normalizeNewlines = (s: string): string =>
  s.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");

export const collapseWhitespace = (s: string): string => s.replace(/\s+/g, " ").trim();

/** Stable sort by start time; keeps input order for equal starts. */
export const sortCues = (cues: CueLine[]): CueLine[] =>
  cues
    .map((c, i) => [c, i] as const)
    .sort((a, b) => a[0].start - b[0].start || a[1] - b[1])
    .map(([c]) => c);
