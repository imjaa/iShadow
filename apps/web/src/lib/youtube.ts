import type { MediaLike } from "./playback-clock";

/** Minimal typings for the YouTube IFrame Player API (avoids a @types dependency). */
export interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  setPlaybackRate(rate: number): void;
  getPlaybackRate(): number;
  destroy(): void;
  /** Undocumented but long-standing: unloads a player module such as captions. */
  unloadModule?(name: string): void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YTPlayer }) => void;
        onStateChange?: (e: { data: number; target: YTPlayer }) => void;
        onError?: (e: { data: number }) => void;
        onApiChange?: (e: { target: YTPlayer }) => void;
      };
    },
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/**
 * Pause this many seconds before the end. If the video actually reaches its end,
 * YouTube covers it with an end screen of suggested videos we can't hide.
 */
export const END_GUARD_SEC = 0.35;

export const YT_STATE = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } as const;

/** Extract the video id from youtu.be / watch?v= / embed / shorts URLs. */
export function parseYouTubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return u.pathname.slice(1).split("/")[0] || null;
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.searchParams.get("v")) return u.searchParams.get("v");
      const m = /^\/(?:embed|shorts|live)\/([\w-]{6,})/.exec(u.pathname);
      return m?.[1] ?? null;
    }
  } catch {
    /* not a URL */
  }
  return null;
}

/**
 * Turn off YouTube's own closed captions; our subtitle panel replaces them.
 * The captions module (re)loads when playback starts or the API changes, so
 * call this on ready, on play and on every API change.
 */
export function hideYouTubeCaptions(p: YTPlayer) {
  try {
    p.unloadModule?.("captions"); // HTML5 player
    p.unloadModule?.("cc"); // legacy name
  } catch {
    /* module not loaded */
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeApi(): Promise<YTNamespace> {
  apiPromise ??= new Promise<YTNamespace>((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT!);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error("Couldn't load the YouTube player"));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

/**
 * Adapts a YouTube player to MediaLike. The IFrame API only refreshes
 * getCurrentTime() a few times per second, so between updates we
 * interpolate from the wall clock. That keeps the karaoke highlight smooth.
 */
export class YouTubeMedia implements MediaLike {
  private lastRaw = -1;
  private lastRawAt = 0;
  private lastReturned = 0;
  private seekTarget: { t: number; at: number } | null = null;

  constructor(private readonly p: YTPlayer) {}

  get paused() {
    const s = this.p.getPlayerState();
    return s !== YT_STATE.PLAYING && s !== YT_STATE.BUFFERING;
  }

  get duration() {
    return this.p.getDuration() || 0;
  }

  get currentTime() {
    const now = performance.now();
    const raw = this.p.getCurrentTime() ?? 0;

    // Right after a seek the API still reports the old position for a moment.
    if (this.seekTarget) {
      const settled = Math.abs(raw - this.seekTarget.t) < 0.6 || now - this.seekTarget.at > 2000;
      if (!settled) return this.seekTarget.t;
      this.seekTarget = null;
      this.lastRaw = -1;
    }

    if (raw !== this.lastRaw) {
      this.lastRaw = raw;
      this.lastRawAt = now;
    }
    if (this.p.getPlayerState() !== YT_STATE.PLAYING) return (this.lastReturned = raw);

    const est = raw + Math.min(1, ((now - this.lastRawAt) / 1000) * this.p.getPlaybackRate());
    // Don't jitter backwards by a few ms when a fresh (slightly lower) raw value arrives.
    const t = est < this.lastReturned && this.lastReturned - est < 0.25 ? this.lastReturned : est;
    return (this.lastReturned = t);
  }

  set currentTime(t: number) {
    this.seekTarget = { t, at: performance.now() };
    this.lastReturned = t;
    this.p.seekTo(t, true);
  }

  get playbackRate() {
    return this.p.getPlaybackRate();
  }

  set playbackRate(r: number) {
    this.p.setPlaybackRate(r);
  }

  play() {
    // We stop just short of the end (see END_GUARD_SEC), so "play" from there restarts.
    if (this.duration > 0 && this.currentTime >= this.duration - END_GUARD_SEC - 0.1) this.currentTime = 0;
    this.p.playVideo();
    return Promise.resolve();
  }

  pause() {
    this.p.pauseVideo();
  }
}
