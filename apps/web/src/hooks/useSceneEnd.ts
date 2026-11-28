import type { CueLine } from "@ishadow/shared";
import { useEffect, useRef } from "react";
import type { PlayerHandle } from "./usePlayer";

/** Seconds of video kept after the last subtitle line finishes (then the outro is skipped). */
export const OUTRO_BUFFER_SEC = 3;
/** Pressing play this close to the scene end restarts from the beginning. */
const REPLAY_WINDOW_SEC = 0.5;

/**
 * Where the scene effectively ends: the last line's end plus a short buffer, capped
 * at the video's own length. Without subtitles the whole video plays.
 */
export function sceneEndTime(cues: readonly CueLine[], duration: number): number {
  if (cues.length === 0) return duration;
  const lastEnd = cues.reduce((m, c) => Math.max(m, c.end), 0);
  const end = lastEnd + OUTRO_BUFFER_SEC;
  return duration > 0 ? Math.min(end, duration) : end;
}

/**
 * Many videos carry an outro after the dialogue. While playing, once the clock passes
 * the scene end, pause and rewind to the start, like the video ending there.
 */
export function useSceneEnd(
  player: PlayerHandle,
  cues: readonly CueLine[],
  onEnded?: () => void,
  enabled = true,
) {
  const end = sceneEndTime(cues, player.duration);
  const active = enabled && cues.length > 0;
  const onEndedRef = useRef(onEnded);
  onEndedRef.current = onEnded;

  // Played through the last line + buffer (or near video end): stop, rewind, and notify.
  useEffect(() => {
    if (!active) return;
    let endedFired = false;

    return player.clock.subscribe(() => {
      const m = player.getMedia();
      if (!m || m.paused) return;
      const t = player.clock.getTime();
      const cutoff = player.duration > 0 ? Math.min(end, player.duration - 0.35) : end;
      if (t >= cutoff - 0.05) {
        m.pause();
        player.seek(0);
        if (!endedFired) {
          endedFired = true;
          onEndedRef.current?.();
        }
      } else if (t < cutoff - 1) {
        endedFired = false;
      }
    });
  }, [active, end, player]);

  // Play pressed while parked at (or just before) the end: replay from the start.
  useEffect(() => {
    if (active && player.isPlaying && player.clock.getTime() >= end - REPLAY_WINDOW_SEC) player.seek(0);
    // Only on the paused → playing transition.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.isPlaying]);

  return end;
}
