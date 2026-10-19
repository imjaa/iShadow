import { describe, expect, it } from "vitest";
import { SubtitleParseError, parseSubtitles, parseVtt } from "../parsers";

describe("parseVtt", () => {
  it("parses basic cues, ids, multi-line payloads and skips NOTE/STYLE", () => {
    const vtt = `WEBVTT - Ragnar

NOTE this is a comment
spanning lines

STYLE
::cue { color: white }

intro
00:00:01.000 --> 00:00:03.500 align:center
Don't waste your time
looking back.

00:03.500 --> 00:05.000
You're not going that way.
`;
    const cues = parseVtt(vtt);
    expect(cues).toHaveLength(2);
    expect(cues[0]).toMatchObject({
      id: "intro",
      start: 1,
      end: 3.5,
      text: "Don't waste your time looking back.",
    });
    expect(cues[1]).toMatchObject({ id: "cue-2", start: 3.5, end: 5, text: "You're not going that way." });
  });

  it("handles CRLF, BOM, hour timestamps and entities", () => {
    const vtt = "\uFEFFWEBVTT\r\n\r\n01:00:00.250 --> 01:00:01.000\r\nTom &amp; Jerry &lt;3\r\n";
    const [cue] = parseVtt(vtt);
    expect(cue).toMatchObject({ start: 3600.25, end: 3601, text: "Tom & Jerry <3" });
  });

  it("strips formatting tags and extracts the speaker from <v>", () => {
    const vtt = `WEBVTT

00:00:00.000 --> 00:00:02.000
<v Ragnar Lothbrok><i>Power</i> is <b>dangerous</b>.</v>
`;
    const [cue] = parseVtt(vtt);
    expect(cue!.text).toBe("Power is dangerous.");
    expect(cue!.speaker).toBe("Ragnar Lothbrok");
  });

  it("uses inline karaoke timestamps as word timings", () => {
    const vtt = `WEBVTT

00:00:10.000 --> 00:00:12.000
Power <00:00:10.600>is <00:00:10.900>dangerous.
`;
    const [cue] = parseVtt(vtt);
    expect(cue!.words).toEqual([
      { text: "Power", start: 10, end: 10.6 },
      { text: "is", start: 10.6, end: 10.9 },
      { text: "dangerous.", start: 10.9, end: 12 },
    ]);
  });

  it("splits a timestamped segment that holds several words by character weight", () => {
    const vtt = `WEBVTT

00:00:00.000 --> 00:00:03.000
aa bbbb <00:00:01.500>end
`;
    const [cue] = parseVtt(vtt);
    expect(cue!.words!.map((w) => [w.text, w.start, w.end])).toEqual([
      ["aa", 0, 0.5],
      ["bbbb", 0.5, 1.5],
      ["end", 1.5, 3],
    ]);
  });

  it("re-joins a word that has a timestamp in the middle of it", () => {
    const vtt = `WEBVTT

00:00:00.000 --> 00:00:02.000
Hel<00:00:00.500>lo world
`;
    const [cue] = parseVtt(vtt);
    expect(cue!.text).toBe("Hello world");
    expect(cue!.words!.map((w) => w.text)).toEqual(["Hello", "world"]);
  });

  it("clamps out-of-range and non-monotonic inline timestamps", () => {
    const vtt = `WEBVTT

00:00:01.000 --> 00:00:02.000
a <00:00:05.000>b <00:00:00.000>c
`;
    const words = parseVtt(vtt)[0]!.words!;
    for (const w of words) {
      expect(w.start).toBeGreaterThanOrEqual(1);
      expect(w.end).toBeLessThanOrEqual(2);
      expect(w.end).toBeGreaterThanOrEqual(w.start);
    }
  });

  it("estimates word timings when there are no inline timestamps", () => {
    const [cue] = parseVtt("WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nhi there\n");
    expect(cue!.words).toHaveLength(2);
    expect(cue!.words![0]!.start).toBe(0);
    expect(cue!.words![1]!.end).toBe(1);
  });

  it("can skip word estimation", () => {
    const [cue] = parseVtt("WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nhi\n", { estimateWords: false });
    expect(cue!.words).toBeUndefined();
  });

  it("skips malformed blocks and empty cues, and sorts by start", () => {
    const vtt = `WEBVTT

00:00:05.000 --> 00:00:06.000
second

garbage line
without timing

00:00:07.000 --> 00:00:06.000
end before start

00:00:08.000 --> 00:00:09.000
<i></i>

00:00:01.000 --> 00:00:02.000
first
`;
    expect(parseVtt(vtt).map((c) => c.text)).toEqual(["first", "second"]);
  });

  it("throws without a WEBVTT header", () => {
    expect(() => parseVtt("00:00:01.000 --> 00:00:02.000\nhello")).toThrow(SubtitleParseError);
  });
});

describe("parseSubtitles", () => {
  it("auto-detects SRT", () => {
    const srt = `1
00:00:01,000 --> 00:00:02,500
<i>Hello</i> there

2
00:00:03,000 --> 00:00:04,000
General {\\an8}Kenobi
`;
    const cues = parseSubtitles(srt);
    expect(cues.map((c) => [c.id, c.start, c.end, c.text])).toEqual([
      ["cue-1", 1, 2.5, "Hello there"],
      ["cue-2", 3, 4, "General Kenobi"],
    ]);
  });

  it("auto-detects VTT", () => {
    expect(parseSubtitles("WEBVTT\n\n00:01.000 --> 00:02.000\nyo")[0]!.text).toBe("yo");
  });
});
