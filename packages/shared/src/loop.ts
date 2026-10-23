/**
 * Loop-line state machine. It's pure: the caller feeds it the current media time
 * and wall clock (seconds), then carries out the returned action on its player.
 *
 *   playing ──(t >= cue.end)──▶ gap (player paused at cue.start) ──(pause elapsed)──▶ playing …
 *
 * After `repeats` plays (and the trailing pause), it returns `finish`.
 */
export interface LoopConfig {
  /** Total number of plays of the line. Use `Infinity` to loop forever. */
  repeats: number;
  /** Silent pause after each play so the user can repeat out loud (seconds). */
  pauseSec: number;
}

export interface LoopState {
  cueIndex: number;
  /** Plays completed so far. */
  completed: number;
  phase: "playing" | "gap";
  /** Wall-clock time (s) when the current gap ends. */
  gapEndsAt: number | null;
}

export type LoopAction =
  | { type: "none" }
  /** Pause the player and move it to `seekTo` while the user speaks. */
  | { type: "pause"; seekTo: number }
  /** Seek to `seekTo` and play. */
  | { type: "replay"; seekTo: number }
  /** Loop is done; continue playback from `seekTo`. */
  | { type: "finish"; seekTo: number };

export interface LoopCue {
  start: number;
  end: number;
}

export const createLoopState = (cueIndex: number): LoopState => ({
  cueIndex,
  completed: 0,
  phase: "playing",
  gapEndsAt: null,
});

/** End-of-line tolerance: rAF ticks rarely land exactly on `end`. */
const END_EPS = 0.04;

export function tickLoop(
  state: LoopState,
  config: LoopConfig,
  cue: LoopCue,
  mediaTime: number,
  wallTime: number,
): { state: LoopState; action: LoopAction } {
  const repeats = Math.max(1, config.repeats);
  const pauseSec = Math.max(0, config.pauseSec);
  const none = { state, action: { type: "none" } as const };

  const afterPlay = (completed: number): { state: LoopState; action: LoopAction } => {
    if (completed >= repeats) {
      return { state: { ...state, completed, phase: "playing", gapEndsAt: null }, action: { type: "finish", seekTo: cue.end } };
    }
    return { state: { ...state, completed, phase: "playing", gapEndsAt: null }, action: { type: "replay", seekTo: cue.start } };
  };

  if (state.phase === "playing") {
    if (mediaTime < cue.end - END_EPS) return none;
    const completed = state.completed + 1;
    if (pauseSec > 0) {
      const seekTo = completed >= repeats ? cue.end : cue.start;
      return {
        state: { ...state, completed, phase: "gap", gapEndsAt: wallTime + pauseSec },
        action: { type: "pause", seekTo },
      };
    }
    return afterPlay(completed);
  }

  // phase === "gap"
  if (state.gapEndsAt !== null && wallTime < state.gapEndsAt) return none;
  return afterPlay(state.completed);
}
