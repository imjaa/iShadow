import { describe, expect, it } from "vitest";
import { ensureWordTimings, estimateWordTimings } from "../words";
import { formatTime, parseTimestamp } from "../time";

describe("estimateWordTimings", () => {
  it("weights by character count, ignoring punctuation", () => {
    // "I" = 1, "am" = 2, "Ragnar!" = 6 letters → 9 total over 9 seconds
    expect(estimateWordTimings("I am Ragnar!", 0, 9)).toEqual([
      { text: "I", start: 0, end: 1 },
      { text: "am", start: 1, end: 3 },
      { text: "Ragnar!", start: 3, end: 9 },
    ]);
  });

  it("covers the whole line and stays contiguous", () => {
    const words = estimateWordTimings("  the gods   are watching  ", 2.1, 4.7);
    expect(words.map((w) => w.text)).toEqual(["the", "gods", "are", "watching"]);
    expect(words[0]!.start).toBe(2.1);
    expect(words.at(-1)!.end).toBe(4.7);
    for (let i = 1; i < words.length; i++) expect(words[i]!.start).toBe(words[i - 1]!.end);
  });

  it("gives punctuation-only tokens a minimum weight", () => {
    const words = estimateWordTimings("— go", 0, 3);
    expect(words[0]!.end).toBeGreaterThan(0);
  });

  it("returns [] for empty text and handles zero-length lines", () => {
    expect(estimateWordTimings("   ", 0, 1)).toEqual([]);
    expect(estimateWordTimings("a b", 1, 1)).toEqual([
      { text: "a", start: 1, end: 1 },
      { text: "b", start: 1, end: 1 },
    ]);
  });

  it("ensureWordTimings fills only missing words", () => {
    const existing = [{ text: "x", start: 0, end: 1 }];
    const out = ensureWordTimings([
      { id: "a", start: 0, end: 1, text: "x", words: existing },
      { id: "b", start: 1, end: 2, text: "y z" },
    ]);
    expect(out[0]!.words).toBe(existing);
    expect(out[1]!.words).toHaveLength(2);
  });
});

describe("time helpers", () => {
  it("parses timestamps", () => {
    expect(parseTimestamp("00:01.5")).toBe(1.5);
    expect(parseTimestamp("1:02:03,045")).toBe(3723.045);
    expect(parseTimestamp("00:61.000")).toBeNull();
    expect(parseTimestamp("nope")).toBeNull();
  });

  it("formats time", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(75.9)).toBe("1:15");
    expect(formatTime(3725)).toBe("1:02:05");
    expect(formatTime(Number.NaN)).toBe("0:00");
  });
});
