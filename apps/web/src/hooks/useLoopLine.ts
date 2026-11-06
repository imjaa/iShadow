import { useCallback, useEffect, useRef, useState } from "react";
import {
  type CueLine,
  type LoopState,
  createLoopState,
  findCurrentCueIndex,
  tickLoop,
} from "@shadowspeak/shared";
import type { PlayerHandle } from "./usePlayer";

export type PauseSetting = number | "auto";

export const REPEAT_OPTIONS = [2, 3, 5, Infinity] as const;
export const PAUSE_OPTIONS: PauseSetting[] = [0, 1, 2, "auto"];

/** "auto" gives the user as long as the line took, plus a breath. */
const resolvePause = (p: PauseSetting, cue: CueLine) =>
  p === "auto" ? cue.end - cue.start + 0.5 : p;

export interface LoopStatus {
  cueIndex: number;
  completed: number;
  phase: LoopState["phase"];
  gapSec: number;
}

/** Runs the shared loop state machine against the player. */
export function useLoopLine(player: PlayerHandle, cues: CueLine[]) {
  const [enabled, setEnabled] = useState(false);
  const [repeats, setRepeats] = useState<number>(3);
  const [pause, setPause] = useState<PauseSetting>("auto");
  const [status, setStatus] = useState<LoopStatus | null>(null);
  const stateRef = useRef<LoopState | null>(null);
  const configRef = useRef({ repeats, pause });
  configRef.current = { repeats, pause };

  const publish = useCallback(
    (s: LoopState | null) => {
      stateRef.current = s;
      if (!s) return setStatus(null);
      const cue = cues[s.cueIndex];
      setStatus((prev) =>
        prev && prev.cueIndex === s.cueIndex && prev.completed === s.completed && prev.phase === s.phase
          ? prev
          : {
              cueIndex: s.cueIndex,
              completed: s.completed,
              phase: s.phase,
              gapSec: cue ? resolvePause(configRef.current.pause, cue) : 0,
            },
      );
    },
    [cues],
  );

  const disable = useCallback(() => {
    setEnabled(false);
    publish(null);
  }, [publish]);

  const enable = useCallback(
    (cueIndex?: number) => {
      if (cues.length === 0) return;
      const t = player.clock.getTime();
      const idx = cueIndex ?? findCurrentCueIndex(cues, t);
      const cue = cues[idx];
      if (!cue) return;
      setEnabled(true);
      publish(createLoopState(idx));
      if (t < cue.start || t >= cue.end) player.seek(cue.start, "loop");
      void player.play();
    },
    [cues, player, publish],
  );

  const toggle = useCallback(() => (enabled ? disable() : enable()), [enabled, enable, disable]);

  // Manual seeks move the loop to whichever line the user landed on.
  useEffect(
    () =>
      player.onSeek((t, source) => {
        if (source !== "user" || !stateRef.current) return;
        publish(createLoopState(findCurrentCueIndex(cues, t)));
      }),
    [player, cues, publish],
  );

  // Our own rAF: during the pause the media time is frozen, so the clock doesn't tick.
  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      let s = stateRef.current;
      const m = player.getMedia();
      if (!s || !m) return;
      const cue = cues[s.cueIndex];
      if (!cue) return;

      // The user pressed play during the pause: skip the rest of the pause.
      if (s.phase === "gap" && !m.paused) s = { ...s, phase: "playing", gapEndsAt: null };

      const cfg = { repeats: configRef.current.repeats, pauseSec: resolvePause(configRef.current.pause, cue) };
      const { state, action } = tickLoop(s, cfg, cue, m.currentTime, performance.now() / 1000);
      switch (action.type) {
        case "pause":
          m.pause();
          player.seek(action.seekTo, "loop");
          break;
        case "replay":
          player.seek(action.seekTo, "loop");
          void player.play();
          break;
        case "finish":
          setEnabled(false);
          publish(null);
          player.seek(action.seekTo, "loop");
          void player.play();
          return;
      }
      if (state !== stateRef.current) publish(state);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [enabled, cues, player, publish]);

  return { enabled, enable, disable, toggle, repeats, setRepeats, pause, setPause, status };
}

export type LoopHandle = ReturnType<typeof useLoopLine>;
