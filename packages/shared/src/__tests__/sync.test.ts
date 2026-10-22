import { describe, expect, it } from "vitest";
import type { CueLine } from "../types";
import {
  findActiveCueIndex,
  findActiveWordIndex,
  findCurrentCueIndex,
  getNextCueIndex,
  getPrevCueIndex,
  getProgress,
  getTimedStatus,
} from "../sync";

const cue = (id: string, start: number, end: number): CueLine => ({ id, start, end, text: id });
// gap between 3 and 4
const cues = [cue("a", 1, 3), cue("b", 4, 6), cue("c", 6, 8)];

describe("findActiveCueIndex", () => {
  it.each([
    [0, -1], // before first
    [1, 0], // inclusive start
    [2.99, 0],
    [3, -1], // exclusive end → gap
    [3.5, -1],
    [4, 1],
    [6, 2], // back-to-back: next cue wins at boundary
    [7.999, 2],
    [8, -1],
    [100, -1],
  ])("t=%s → %s", (t, expected) => {
    expect(findActiveCueIndex(cues, t)).toBe(expected);
  });

  it("returns -1 for empty input", () => {
    expect(findActiveCueIndex([], 1)).toBe(-1);
  });

  it("prefers the latest-started cue when cues overlap", () => {
    const overlap = [cue("long", 0, 10), cue("short", 2, 3)];
    expect(findActiveCueIndex(overlap, 2.5)).toBe(1);
    expect(findActiveCueIndex(overlap, 5)).toBe(0); // short is over, long still active
  });

  it("matches a linear scan on a large random set", () => {
    const many: CueLine[] = [];
    let t = 0;
    for (let i = 0; i < 500; i++) {
      t += Math.random() * 0.5;
      const start = t;
      t += 0.2 + Math.random() * 2;
      many.push(cue(String(i), start, t));
    }
    for (let k = 0; k < 2000; k++) {
      const q = Math.random() * (t + 1);
      const linear = many.findIndex((c) => q >= c.start && q < c.end);
      expect(findActiveCueIndex(many, q)).toBe(linear);
    }
  });
});

describe("findCurrentCueIndex", () => {
  it("falls back to the last cue in a gap and 0 before the first cue", () => {
    expect(findCurrentCueIndex(cues, 0)).toBe(0);
    expect(findCurrentCueIndex(cues, 3.5)).toBe(0);
    expect(findCurrentCueIndex(cues, 5)).toBe(1);
    expect(findCurrentCueIndex(cues, 50)).toBe(2);
    expect(findCurrentCueIndex([], 1)).toBe(-1);
  });
});

describe("findActiveWordIndex", () => {
  const words = [
    { text: "one", start: 0, end: 1 },
    { text: "two", start: 1.2, end: 2 },
  ];
  it("finds the word being spoken and -1 in gaps", () => {
    expect(findActiveWordIndex(words, -0.1)).toBe(-1);
    expect(findActiveWordIndex(words, 0.5)).toBe(0);
    expect(findActiveWordIndex(words, 1.1)).toBe(-1);
    expect(findActiveWordIndex(words, 1.2)).toBe(1);
    expect(findActiveWordIndex(words, 2)).toBe(-1);
  });
});

describe("status & progress", () => {
  it("classifies past / active / upcoming", () => {
    expect(getTimedStatus(cues[0]!, 0.5)).toBe("upcoming");
    expect(getTimedStatus(cues[0]!, 1)).toBe("active");
    expect(getTimedStatus(cues[0]!, 3)).toBe("past");
  });

  it("computes clamped progress", () => {
    expect(getProgress(cues[0]!, 0)).toBe(0);
    expect(getProgress(cues[0]!, 2)).toBe(0.5);
    expect(getProgress(cues[0]!, 9)).toBe(1);
    expect(getProgress({ start: 1, end: 1 }, 1)).toBe(1);
  });
});

describe("line navigation", () => {
  it("next goes to the following cue, even from a cue's exact start", () => {
    expect(getNextCueIndex(cues, 0)).toBe(0);
    expect(getNextCueIndex(cues, 1)).toBe(1);
    expect(getNextCueIndex(cues, 3.5)).toBe(1);
    expect(getNextCueIndex(cues, 4)).toBe(2);
    expect(getNextCueIndex(cues, 7)).toBe(-1);
  });

  it("prev restarts the current line if well into it, otherwise goes back", () => {
    expect(getPrevCueIndex(cues, 4.3)).toBe(0); // just started b
    expect(getPrevCueIndex(cues, 5.5)).toBe(1); // deep into b → restart b
    expect(getPrevCueIndex(cues, 3.5)).toBe(0); // gap after a → replay a
    expect(getPrevCueIndex(cues, 0)).toBe(0);
    expect(getPrevCueIndex([], 0)).toBe(-1);
  });
});
