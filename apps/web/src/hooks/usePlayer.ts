import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type MediaLike, PlaybackClock, SimulatedMedia } from "@/lib/playback-clock";
import { END_GUARD_SEC, YT_STATE, YouTubeMedia, hideYouTubeCaptions, loadYouTubeApi } from "@/lib/youtube";

export type PlayerMode = "loading" | "video" | "youtube" | "demo";
export type SeekSource = "user" | "loop" | "record";
type SeekListener = (t: number, source: SeekSource) => void;

export const PLAYBACK_RATES = [0.5, 0.75, 1] as const;

/**
 * Drives a scene video (or a SimulatedMedia in demo mode) and publishes
 * `video.currentTime` to a PlaybackClock on every animation frame. That's
 * smoother than `timeupdate`, which only fires ~4×/s.
 */
export function usePlayer({ durationHint, youtubeId }: { durationHint: number; youtubeId?: string | null }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  /** Container the YouTube iframe is mounted into (YouTube mode only). */
  const ytHostRef = useRef<HTMLDivElement>(null);
  /** The 16:9 picture frame (video/iframe + overlays). Tab capture crops to it. */
  const frameRef = useRef<HTMLDivElement>(null);
  const ytRef = useRef<YouTubeMedia | null>(null);
  const demoRef = useRef<SimulatedMedia | null>(null);
  const clock = useMemo(() => new PlaybackClock(), []);
  const [mode, setModeState] = useState<PlayerMode>("loading");
  const modeRef = useRef<PlayerMode>("loading");
  const [isPlaying, setIsPlaying] = useState(false);
  const playingRef = useRef(false);
  const [rate, setRateState] = useState(1);
  const [duration, setDuration] = useState(durationHint);
  const [isBuffering, setIsBuffering] = useState(false);
  /** YouTube reached ENDED anyway (e.g. seek to the very end while playing): cover its end screen. */
  const [ytEnded, setYtEnded] = useState(false);
  /** YouTube IFrame API error code, if the embed refused to play. */
  const [youtubeError, setYoutubeError] = useState<number | null>(null);
  const seekListeners = useRef(new Set<SeekListener>());

  const setMode = useCallback((m: PlayerMode) => {
    modeRef.current = m;
    setModeState(m);
  }, []);

  const getMedia = useCallback((): MediaLike | null => {
    if (modeRef.current === "demo") return demoRef.current;
    if (modeRef.current === "video") return videoRef.current;
    if (modeRef.current === "youtube") return ytRef.current;
    return null;
  }, []);

  // rAF loop → clock
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const m = getMedia();
      if (m) {
        if (m instanceof SimulatedMedia) m.tick();
        // Never let YouTube reach its end screen (suggested-videos grid over the picture).
        if (m instanceof YouTubeMedia && !m.paused && m.duration > 0 && m.currentTime >= m.duration - END_GUARD_SEC) m.pause();
        clock.set(m.currentTime);
        const playing = !m.paused;
        if (playing !== playingRef.current) {
          playingRef.current = playing;
          setIsPlaying(playing);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [clock, getMedia]);

  const enterDemoMode = useCallback(() => {
    if (modeRef.current === "demo") return;
    demoRef.current = new SimulatedMedia(durationHint);
    demoRef.current.playbackRate = rate;
    setDuration(durationHint);
    setMode("demo");
  }, [durationHint, rate, setMode]);

  // YouTube source: embed via the official IFrame API (no download needed).
  useEffect(() => {
    const host = ytHostRef.current;
    if (!youtubeId || !host) return;
    let disposed = false;
    let yt: { destroy(): void } | null = null;
    loadYouTubeApi()
      .then((YT) => {
        if (disposed) return;
        const mount = document.createElement("div"); // YT replaces this node; keep React's node intact
        host.appendChild(mount);
        yt = new YT.Player(mount, {
          videoId: youtubeId,
          width: "100%",
          height: "100%",
          playerVars: {
            controls: 0,
            disablekb: 1,
            fs: 0,
            rel: 0,
            playsinline: 1,
            iv_load_policy: 3,
            cc_load_policy: 0, // only a hint: YouTube still honours account/uploader defaults, hence hideYouTubeCaptions
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (disposed) return;
              hideYouTubeCaptions(e.target);
              ytRef.current = new YouTubeMedia(e.target);
              const d = e.target.getDuration();
              if (d > 0) setDuration(d);
              setMode("youtube");
            },
            onStateChange: (e) => {
              setIsBuffering(e.data === YT_STATE.BUFFERING);
              setYtEnded(e.data === YT_STATE.ENDED);
              if (e.data === YT_STATE.PLAYING || e.data === YT_STATE.BUFFERING) hideYouTubeCaptions(e.target);
              const d = e.target.getDuration();
              if (d > 0) setDuration(d);
            },
            onApiChange: (e) => hideYouTubeCaptions(e.target),
            onError: (e) => {
              // 2 bad id · 5 HTML5 error · 100 removed/private · 101/150 embedding disabled or age-restricted
              console.warn(`[youtube] player error ${e.data} for video ${youtubeId}`);
              if (disposed) return;
              setYoutubeError(e.data);
              enterDemoMode(); // a dead embed is worse than demo mode
            },
          },
        });
      })
      .catch(() => !disposed && enterDemoMode());
    return () => {
      disposed = true;
      yt?.destroy();
      ytRef.current = null;
      host.replaceChildren();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [youtubeId]);

  // Video element events
  useEffect(() => {
    const v = videoRef.current;
    if (!v || youtubeId) return;
    const onMeta = () => {
      if (modeRef.current === "demo") return;
      if (Number.isFinite(v.duration) && v.duration > 0) setDuration(v.duration);
      setMode("video");
    };
    const onError = () => enterDemoMode();
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => setIsBuffering(false);
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("error", onError);
    v.addEventListener("waiting", onWaiting);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("canplay", onPlaying);
    if (v.readyState >= 1) onMeta();
    if (v.error) onError();
    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("error", onError);
      v.removeEventListener("waiting", onWaiting);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("canplay", onPlaying);
    };
  }, [enterDemoMode, setMode, youtubeId]);

  const play = useCallback(async () => {
    try {
      await getMedia()?.play();
    } catch {
      /* autoplay/abort errors are harmless here */
    }
  }, [getMedia]);

  const pause = useCallback(() => getMedia()?.pause(), [getMedia]);

  const toggle = useCallback(() => {
    const m = getMedia();
    if (!m) return;
    if (m.paused) void play();
    else m.pause();
  }, [getMedia, play]);

  const seek = useCallback(
    (t: number, source: SeekSource = "user") => {
      const m = getMedia();
      if (!m) return;
      const max = Number.isFinite(m.duration) && m.duration > 0 ? m.duration : duration;
      const clamped = Math.min(Math.max(0, t), max);
      m.currentTime = clamped;
      clock.set(clamped);
      for (const l of seekListeners.current) l(clamped, source);
    },
    [clock, duration, getMedia],
  );

  const setRate = useCallback(
    (r: number) => {
      const m = getMedia();
      if (m) m.playbackRate = r;
      setRateState(r);
    },
    [getMedia],
  );

  const onSeek = useCallback((l: SeekListener) => {
    seekListeners.current.add(l);
    return () => {
      seekListeners.current.delete(l);
    };
  }, []);

  return useMemo(
    () => ({
      videoRef,
      ytHostRef,
      frameRef,
      youtubeError,
      ytEnded,
      clock,
      mode,
      isPlaying,
      isBuffering,
      rate,
      duration,
      getMedia,
      play,
      pause,
      toggle,
      seek,
      setRate,
      onSeek,
    }),
    [clock, mode, youtubeError, ytEnded, isPlaying, isBuffering, rate, duration, getMedia, play, pause, toggle, seek, setRate, onSeek],
  );
}

export type PlayerHandle = ReturnType<typeof usePlayer>;
