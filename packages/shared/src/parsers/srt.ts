import type { CueLine } from "../types";
import { parseTimestamp } from "../time";
import { estimateWordTimings } from "../words";
import { type ParseOptions, collapseWhitespace, decodeEntities, normalizeNewlines, sortCues } from "./common";

const TIMING_RE = /^(\S+)[ \t]+-->[ \t]+(\S+)/;

/** Parse an SRT document into sorted cue lines. */
export function parseSrt(input: string, options: ParseOptions = {}): CueLine[] {
  const { estimateWords = true } = options;
  const blocks = normalizeNewlines(input).trim().split(/\n[ \t]*\n/);
  const cues: CueLine[] = [];

  for (const block of blocks) {
    const lines = block.split("\n");
    const timingIdx = lines.findIndex((l) => l.includes("-->"));
    if (timingIdx < 0) continue;
    const m = TIMING_RE.exec(lines[timingIdx]!.trim());
    const start = m ? parseTimestamp(m[1]!) : null;
    const end = m ? parseTimestamp(m[2]!) : null;
    if (start === null || end === null || end < start) continue;

    const text = collapseWhitespace(
      decodeEntities(lines.slice(timingIdx + 1).join(" ").replace(/<[^>]*>|\{\\[^}]*\}/g, "")),
    );
    if (!text) continue;

    const idLine = timingIdx > 0 ? lines[timingIdx - 1]!.trim() : "";
    const cue: CueLine = { id: idLine ? `cue-${idLine}` : `cue-${cues.length + 1}`, start, end, text };
    if (estimateWords) cue.words = estimateWordTimings(text, start, end);
    cues.push(cue);
  }
  return sortCues(cues);
}
