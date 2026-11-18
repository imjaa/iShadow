import { describe, expect, it } from "vitest";
import { addDays, computeStreaks, dayToDate, localDay, mergeLines, sessionMinutes } from "../../src/modules/progress/streak";

describe("localDay", () => {
  it("uses the user's timezone, not UTC", () => {
    const at = new Date("2026-11-18T23:30:00.000Z");
    expect(localDay(at, 0)).toBe("2026-11-18");
    expect(localDay(at, -180)).toBe("2026-11-19"); // UTC+3 (Addis Ababa): already the 19th
    expect(localDay(at, 480)).toBe("2026-11-18"); // UTC−8
    expect(localDay(new Date("2026-11-18T03:00:00.000Z"), 480)).toBe("2026-11-17");
  });
});

describe("addDays / dayToDate", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
    expect(dayToDate("2026-11-18").toISOString()).toBe("2026-11-18T00:00:00.000Z");
  });
});

describe("computeStreaks", () => {
  const today = "2026-11-18";

  it("no practice → 0", () => {
    expect(computeStreaks([], today)).toEqual({ current: 0, longest: 0 });
  });

  it("counts consecutive days ending today", () => {
    expect(computeStreaks(["2026-11-16", "2026-11-17", "2026-11-18"], today)).toEqual({ current: 3, longest: 3 });
  });

  it("keeps the streak alive if the last practice was yesterday", () => {
    expect(computeStreaks(["2026-11-16", "2026-11-17"], today).current).toBe(2);
  });

  it("breaks after a missed day", () => {
    expect(computeStreaks(["2026-11-15", "2026-11-16"], today).current).toBe(0);
  });

  it("longest streak can be in the past", () => {
    const days = ["2026-10-01", "2026-10-02", "2026-10-03", "2026-10-04", "2026-11-18"];
    expect(computeStreaks(days, today)).toEqual({ current: 1, longest: 4 });
  });

  it("ignores duplicates and order", () => {
    expect(computeStreaks(["2026-11-18", "2026-11-17", "2026-11-18"], today)).toEqual({ current: 2, longest: 2 });
  });
});

describe("sessionMinutes", () => {
  it("rounds up, any practice counts as a minute", () => {
    expect(sessionMinutes(5)).toBe(1);
    expect(sessionMinutes(60)).toBe(1);
    expect(sessionMinutes(61)).toBe(2);
    expect(sessionMinutes(95)).toBe(2);
  });
});

describe("mergeLines", () => {
  it("returns a sorted union without duplicates", () => {
    expect(mergeLines([3, 1], [2, 3, 0])).toEqual([0, 1, 2, 3]);
    expect(mergeLines([], [])).toEqual([]);
  });
});
