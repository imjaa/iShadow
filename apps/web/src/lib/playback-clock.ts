import { useSyncExternalStore } from "react";

/**
 * Tiny external store holding the playback time. It's written once per
 * animation frame; components subscribe with a selector, so only the ones whose
 * selected value changes re-render (e.g. the cue index changes ~once per line,
 * the karaoke line updates every frame).
 */
export class PlaybackClock {
  private time = 0;
  private listeners = new Set<() => void>();

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getTime = () => this.time;

  set(t: number) {
    if (t === this.time) return;
    this.time = t;
    for (const l of this.listeners) l();
  }
}

/** Subscribe to a derived value of the clock. The selector must return a primitive (or stable) value. */
export function useClock<T>(clock: PlaybackClock, selector: (t: number) => T): T {
  return useSyncExternalStore(clock.subscribe, () => selector(clock.getTime()));
}

/** The subset of HTMLMediaElement the player uses. */
export interface MediaLike {
  readonly paused: boolean;
  readonly duration: number;
  currentTime: number;
  playbackRate: number;
  play(): Promise<void>;
  pause(): void;
}

/**
 * A media element stand-in driven by the wall clock. Used in "demo mode" when
 * the scene video hasn't been added yet, so subtitles, loops and recording can
 * still be exercised.
 */
export class SimulatedMedia implements MediaLike {
  private base = 0;
  private startedAt: number | null = null;
  private rate = 1;

  constructor(public readonly duration: number) {}

  get paused() {
    return this.startedAt === null;
  }

  get currentTime() {
    if (this.startedAt === null) return this.base;
    const t = this.base + ((performance.now() - this.startedAt) / 1000) * this.rate;
    return Math.min(t, this.duration);
  }

  set currentTime(t: number) {
    this.base = Math.min(Math.max(0, t), this.duration);
    if (this.startedAt !== null) this.startedAt = performance.now();
  }

  get playbackRate() {
    return this.rate;
  }

  set playbackRate(r: number) {
    this.base = this.currentTime;
    if (this.startedAt !== null) this.startedAt = performance.now();
    this.rate = r;
  }

  play() {
    if (this.currentTime >= this.duration) this.base = 0;
    if (this.startedAt === null) this.startedAt = performance.now();
    return Promise.resolve();
  }

  pause() {
    this.base = this.currentTime;
    this.startedAt = null;
  }

  /** Call every frame: stops at the end like a real video. */
  tick() {
    if (!this.paused && this.currentTime >= this.duration) this.pause();
  }
}
