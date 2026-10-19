import type { CueLine, CueWord } from "../types";
import { clamp, parseTimestamp } from "../time";
import { distributeWords, estimateWordTimings, splitWords } from "../words";
import {
  type ParseOptions,
  SubtitleParseError,
  collapseWhitespace,
  decodeEntities,
  normalizeNewlines,
  sortCues,
} from "./common";

const TIMING_RE = /^(\S+)[ \t]+-->[ \t]+(\S+)/;

interface Segment {
  start: number;
  text: string;
}

interface Payload {
  text: string;
  speaker?: string;
  segments: Segment[];
  hasTimestamps: boolean;
}

/**
 * Parse a cue payload: strips tags, decodes entities, extracts the speaker
 * from `<v Name>`, and splits text on inline karaoke timestamps
 * (`<00:00:01.200>`), so each segment knows when it starts.
 */
function parsePayload(raw: string, cueStart: number, cueEnd: number): Payload {
  const segments: Segment[] = [{ start: cueStart, text: "" }];
  let speaker: string | undefined;
  let hasTimestamps = false;
  const tagRe = /<([^>]*)>/g;
  const src = raw.replace(/\n/g, " ");
  let last = 0;
  let m: RegExpExecArray | null;

  const pushText = (t: string) => {
    if (t) segments[segments.length - 1]!.text += decodeEntities(t);
  };

  while ((m = tagRe.exec(src))) {
    pushText(src.slice(last, m.index));
    last = tagRe.lastIndex;
    const tag = m[1]!.trim();
    const ts = /^\d/.test(tag) ? parseTimestamp(tag) : null;
    if (ts !== null) {
      // Clamp into the cue and keep timestamps monotonic.
      const prev = segments[segments.length - 1]!.start;
      segments.push({ start: Math.max(prev, clamp(ts, cueStart, cueEnd)), text: "" });
      hasTimestamps = true;
    } else if (/^v[\s.]/.test(tag)) {
      const name = tag.replace(/^v(\.[^\s]*)?\s*/, "").trim();
      if (name) speaker = name;
    }
    // Other tags (<c>, <i>, <b>, <u>, <lang>, <ruby>, closing tags) are dropped.
  }
  pushText(src.slice(last));

  return {
    text: collapseWhitespace(segments.map((s) => s.text).join("")),
    speaker,
    segments,
    hasTimestamps,
  };
}

/** Turn timestamped segments into per-word timings. */
function wordsFromSegments(segments: Segment[], cueEnd: number): CueWord[] {
  const groups: { start: number; end: number; words: string[] }[] = [];
  let prevEndsWithSpace = true;

  segments.forEach((seg, i) => {
    const end = segments[i + 1]?.start ?? cueEnd;
    const tokens = splitWords(seg.text);
    // A timestamp in the middle of a word ("Hel<t>lo"): glue the fragment back on.
    const startsMidWord = seg.text.length > 0 && !/^\s/.test(seg.text) && !prevEndsWithSpace;
    if (startsMidWord && tokens.length > 0) {
      const target = [...groups].reverse().find((g) => g.words.length > 0);
      if (target) target.words[target.words.length - 1] += tokens.shift()!;
    }
    if (seg.text.length > 0) prevEndsWithSpace = /\s$/.test(seg.text);
    groups.push({ start: seg.start, end: Math.max(end, seg.start), words: tokens });
  });

  return groups.flatMap((g) => distributeWords(g.words, g.start, g.end));
}

/** Parse a WebVTT document into sorted cue lines. */
export function parseVtt(input: string, options: ParseOptions = {}): CueLine[] {
  const { estimateWords = true } = options;
  const text = normalizeNewlines(input);
  const blocks = text.split(/\n[ \t]*\n/);

  if (!/^WEBVTT(?:[ \t].*)?$/.test(blocks[0]?.split("\n")[0] ?? "")) {
    throw new SubtitleParseError("Not a WebVTT file: missing WEBVTT header");
  }

  const cues: CueLine[] = [];
  for (const block of blocks.slice(1)) {
    const lines = block.split("\n").filter((l, i, arr) => !(l.trim() === "" && i === arr.length - 1));
    if (lines.length === 0) continue;
    const head = lines[0]!.trim();
    if (head === "" || /^(NOTE|STYLE|REGION)(\s|$)/.test(head)) continue;

    const timingIdx = head.includes("-->") ? 0 : 1;
    const timing = TIMING_RE.exec(lines[timingIdx]?.trim() ?? "");
    if (!timing) continue; // malformed block: skip rather than fail the whole file
    const start = parseTimestamp(timing[1]!);
    const end = parseTimestamp(timing[2]!);
    if (start === null || end === null || end < start) continue;

    const payload = parsePayload(lines.slice(timingIdx + 1).join("\n"), start, end);
    if (!payload.text) continue;

    const cue: CueLine = {
      id: timingIdx === 1 ? head : `cue-${cues.length + 1}`,
      start,
      end,
      text: payload.text,
    };
    if (payload.speaker) cue.speaker = payload.speaker;
    if (payload.hasTimestamps) cue.words = wordsFromSegments(payload.segments, end);
    else if (estimateWords) cue.words = estimateWordTimings(payload.text, start, end);
    cues.push(cue);
  }
  return sortCues(cues);
}
