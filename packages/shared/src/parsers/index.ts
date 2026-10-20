import type { CueLine } from "../types";
import type { ParseOptions } from "./common";
import { parseSrt } from "./srt";
import { parseVtt } from "./vtt";

export { parseVtt } from "./vtt";
export { parseSrt } from "./srt";
export { SubtitleParseError, type ParseOptions } from "./common";

export type SubtitleFormat = "vtt" | "srt";

export const detectSubtitleFormat = (text: string): SubtitleFormat =>
  /^\uFEFF?WEBVTT/.test(text) ? "vtt" : "srt";

/** Parse WebVTT or SRT, auto-detecting the format. */
export function parseSubtitles(text: string, options?: ParseOptions): CueLine[] {
  return detectSubtitleFormat(text) === "vtt" ? parseVtt(text, options) : parseSrt(text, options);
}
