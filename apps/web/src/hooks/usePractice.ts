import { type CueLine, findCurrentCueIndex } from "@ishadow/shared";
import type { SceneProgressDto } from "@ishadow/shared/api";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { authClient, isSigningOut } from "@/lib/auth";
import type { LoopStatus } from "./useLoopLine";
import type { PlayerHandle } from "./usePlayer";

/** Don't save (or create a guest account) for less practice than this. */
const MIN_SECONDS = 10;
const FLUSH_EVERY_MS = 60_000;
/** Largest clock step between two 500 ms ticks that still counts as playing (1× plus slack). */
const MAX_TICK_STEP_SEC = 1.5;

/**
 * Tracks practice on a scene and saves it:
 *  - seconds actually played, lines heard to the end, loop repetitions, playback rate;
 *  - flushed every minute, when the tab is hidden, and when leaving the page.
 * Guests get an anonymous session on their first save; Better Auth merges it into
 * their account when they sign up (see the backend's mergeGuest).
 */
export function usePractice(sceneId: string, player: PlayerHandle, cues: CueLine[], loopStatus: LoopStatus | null) {
  const [progress, setProgress] = useState<SceneProgressDto | null>(null);
  /** Bumps the moment a play-through reaches the end of the final line (before it's saved). */
  const [completions, setCompletions] = useState(0);
  const { data: session, isPending } = authClient.useSession();
  const userId = session?.user.id;

  // Saved progress for the practiced-line marks.
  useEffect(() => {
    if (isPending) return;
    if (!userId) return setProgress(null);
    const ctrl = new AbortController();
    api.progress(sceneId, ctrl.signal).then(setProgress, () => undefined);
    return () => ctrl.abort();
  }, [sceneId, userId, isPending]);

  const acc = useRef({ startedAt: new Date(), seconds: 0, lines: new Set<number>(), loops: 0, completed: false });
  const live = useRef({ player, cues });
  live.current = { player, cues };

  // Count played seconds and lines heard to their end.
  useEffect(() => {
    let lastCue = -1;
    let lastTick = performance.now();
    /** Clock time at the previous tick, to tell playing through a point from seeking onto it. */
    let lastTime = -1;
    const t = setInterval(() => {
      const now = performance.now();
      const { player: p, cues: c } = live.current;
      const time = p.clock.getTime();
      if (p.isPlaying) {
        acc.current.seconds += (now - lastTick) / 1000;
        const i = findCurrentCueIndex(c, time);
        if (lastCue >= 0 && i === lastCue + 1) acc.current.lines.add(lastCue); // moved on naturally → line heard
        const last = c[c.length - 1];
        // Played through the end of the final line → the whole scene counts as completed once.
        const endAt = last ? last.end - 0.2 : Infinity;
        if (last && time >= endAt && !acc.current.completed) {
          acc.current.lines.add(c.length - 1);
          acc.current.completed = true;
          setCompletions((n) => n + 1);
        } else if (time < endAt - 2) {
          acc.current.completed = false;
        }
        lastCue = i;
      }
      lastTime = time; // also follows seeks made while paused
      lastTick = now;
    }, 500);
    return () => clearInterval(t);
  }, []);

  const triggerCompletion = useCallback(() => {
    acc.current.completed = true;
    setCompletions((n) => n + 1);
  }, []);

  // A completed loop repetition counts the line as practiced.
  const lastCompleted = useRef<{ cue: number; n: number } | null>(null);
  useEffect(() => {
    if (!loopStatus) return;
    const prev = lastCompleted.current;
    if (prev && prev.cue === loopStatus.cueIndex && loopStatus.completed > prev.n) {
      acc.current.loops += loopStatus.completed - prev.n;
      acc.current.lines.add(loopStatus.cueIndex);
    }
    lastCompleted.current = { cue: loopStatus.cueIndex, n: loopStatus.completed };
  }, [loopStatus]);

  const flushing = useRef(false);
  const flush = useCallback(async () => {
    if (isSigningOut()) return;
    const a = acc.current;
    if (flushing.current || a.seconds < MIN_SECONDS) return;
    flushing.current = true;
    const payload = {
      sceneId,
      startedAt: a.startedAt.toISOString(),
      durationSec: Math.round(a.seconds),
      linesPracticed: a.lines.size,
      loopsCount: a.loops,
      playbackRate: live.current.player.rate,
      practicedLines: [...a.lines],
      tzOffsetMin: new Date().getTimezoneOffset(),
    };
    const completed = a.completed;
    acc.current = { startedAt: new Date(), seconds: 0, lines: new Set(), loops: 0, completed: false };
    try {
      if (isSigningOut()) return;
      const current = await authClient.getSession();
      if (isSigningOut()) return;
      if (!current.data) {
        if (isSigningOut()) throw new Error("signing out"); // don't start a guest session mid sign-out
        await authClient.signIn.anonymous(); // guest mode
      }
      if (isSigningOut()) return;
      const res = await api.recordPractice(payload);
      setProgress(completed ? await api.updateProgress(sceneId, { completed: true }) : res.progress);
    } catch {
      if (!isSigningOut()) {
        // Keep the practice for the next attempt.
        acc.current.seconds += payload.durationSec;
        payload.practicedLines.forEach((l) => acc.current.lines.add(l));
        acc.current.loops += payload.loopsCount;
        acc.current.completed ||= completed;
      }
    } finally {
      flushing.current = false;
    }
  }, [sceneId]);

  useEffect(() => {
    const t = setInterval(() => void flush(), FLUSH_EVERY_MS);
    const onHide = () => document.visibilityState === "hidden" && void flush();
    document.addEventListener("visibilitychange", onHide);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onHide);
      if (!isSigningOut()) void flush(); // leaving the scene
    };
  }, [flush]);

  return { progress, practiced: new Set(progress?.completedLines ?? []), flush, completions, triggerCompletion };
}

/** Favorite toggle. Guests are sent to sign up (favorites need an account). */
export function useFavorite(sceneId: string) {
  const { data: session } = authClient.useSession();
  const signedIn = !!session && !session.user.isAnonymous;
  const [isFavorite, setFavorite] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!signedIn) return setFavorite(false);
    const ctrl = new AbortController();
    api.favorites(ctrl.signal).then((f) => setFavorite(f.some((x) => x.sceneId === sceneId)), () => undefined);
    return () => ctrl.abort();
  }, [sceneId, signedIn]);

  const toggle = useCallback(async () => {
    setBusy(true);
    const next = !isFavorite;
    setFavorite(next); // optimistic
    try {
      await (next ? api.addFavorite(sceneId) : api.removeFavorite(sceneId));
    } catch {
      setFavorite(!next);
    } finally {
      setBusy(false);
    }
  }, [isFavorite, sceneId]);

  return { isFavorite, toggle, busy, signedIn };
}
