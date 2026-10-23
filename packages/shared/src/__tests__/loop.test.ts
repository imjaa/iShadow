import { describe, expect, it } from "vitest";
import { createLoopState, tickLoop, type LoopState } from "../loop";

const cue = { start: 2, end: 4 };

describe("tickLoop", () => {
  it("does nothing while the line is playing", () => {
    const s = createLoopState(0);
    expect(tickLoop(s, { repeats: 3, pauseSec: 0 }, cue, 3, 0).action).toEqual({ type: "none" });
  });

  it("replays immediately with no pause, then finishes after N plays", () => {
    const cfg = { repeats: 2, pauseSec: 0 };
    let s: LoopState = createLoopState(0);
    let r = tickLoop(s, cfg, cue, 4, 0);
    expect(r.action).toEqual({ type: "replay", seekTo: 2 });
    s = r.state;
    expect(s.completed).toBe(1);
    r = tickLoop(s, cfg, cue, 3.99, 1); // within end tolerance
    expect(r.action).toEqual({ type: "finish", seekTo: 4 });
  });

  it("pauses after each play, waits, then replays", () => {
    const cfg = { repeats: 2, pauseSec: 1.5 };
    let r = tickLoop(createLoopState(0), cfg, cue, 4, 10);
    expect(r.action).toEqual({ type: "pause", seekTo: 2 });
    expect(r.state).toMatchObject({ phase: "gap", gapEndsAt: 11.5, completed: 1 });

    expect(tickLoop(r.state, cfg, cue, 2, 11).action).toEqual({ type: "none" });
    r = tickLoop(r.state, cfg, cue, 2, 11.5);
    expect(r.action).toEqual({ type: "replay", seekTo: 2 });
    expect(r.state.phase).toBe("playing");

    // second (last) play ends → pause at end, then finish
    r = tickLoop(r.state, cfg, cue, 4, 20);
    expect(r.action).toEqual({ type: "pause", seekTo: 4 });
    r = tickLoop(r.state, cfg, cue, 4, 21.5);
    expect(r.action).toEqual({ type: "finish", seekTo: 4 });
  });

  it("loops forever with Infinity", () => {
    const cfg = { repeats: Infinity, pauseSec: 0 };
    let s = createLoopState(0);
    for (let i = 0; i < 50; i++) {
      const r = tickLoop(s, cfg, cue, 4, i);
      expect(r.action.type).toBe("replay");
      s = r.state;
    }
  });

  it("treats repeats < 1 as a single play", () => {
    const r = tickLoop(createLoopState(0), { repeats: 0, pauseSec: 0 }, cue, 4, 0);
    expect(r.action.type).toBe("finish");
  });
});
