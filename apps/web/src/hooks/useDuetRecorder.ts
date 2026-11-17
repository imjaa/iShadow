import { useCallback, useEffect, useRef, useState } from "react";
import { type CueLine, findActiveCueIndex } from "@shadowspeak/shared";
import { createAudioMix, type AudioMix } from "@/recording/audio-mix";
import { type DuetLayout, OUT_FPS, OUT_H, OUT_W, drawFrame, sourceFrom } from "@/recording/compositor";
import type { PlayerHandle } from "./usePlayer";
import type { TabCapture } from "./useTabCapture";

export type RecorderPhase = "idle" | "countdown" | "recording" | "done";

export interface Recording {
  blob: Blob;
  url: string;
  mimeType: string;
  durationSec: number;
}

interface Options {
  player: PlayerHandle;
  cues: CueLine[];
  layout: DuetLayout;
  mirror: boolean;
  camera: HTMLVideoElement | null;
  micStream: MediaStream | null;
  posterUrl: string;
  mimeType: string;
  /** Live capture of the YouTube player (tab capture). Replaces the poster when present. */
  sceneCapture: TabCapture | null;
}

const MAX_RECORDING_SEC = 5 * 60;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Composites the scene + camera onto a 1080×1920 canvas (always running, so the
 * canvas doubles as a live preview) and records it with MediaRecorder,
 * together with the Web Audio mix of scene audio + mic.
 */
export function useDuetRecorder(opts: Options) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<RecorderPhase>("idle");
  const [count, setCount] = useState(3);
  const [elapsed, setElapsed] = useState(0);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [error, setError] = useState<string | null>(null);

  const optsRef = useRef(opts);
  optsRef.current = opts;
  const phaseRef = useRef<RecorderPhase>("idle");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const mixRef = useRef<AudioMix | null>(null);
  const startedAtRef = useRef(0);
  const prevRateRef = useRef(1);
  const cancelCountdown = useRef<(() => void) | null>(null);
  const posterRef = useRef<HTMLImageElement | null>(null);
  const captureRef = useRef<TabCapture | null>(opts.sceneCapture);
  useEffect(() => {
    captureRef.current = opts.sceneCapture;
  }, [opts.sceneCapture]);

  const setPhaseBoth = (p: RecorderPhase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  // Poster stands in for the scene in demo mode.
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = opts.posterUrl;
    posterRef.current = img;
  }, [opts.posterUrl]);

  // Make sure canvas fonts are ready before the first frame matters.
  useEffect(() => {
    void document.fonts?.load(`600 58px "Inter Variable"`);
    void document.fonts?.load(`44px "Bebas Neue"`);
  }, []);

  const stop = useCallback(() => {
    cancelCountdown.current?.();
    const rec = recorderRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    const { player } = optsRef.current;
    player.pause();
    player.setRate(prevRateRef.current);
    if (phaseRef.current === "countdown") setPhaseBoth("idle");
  }, []);

  // Render loop (preview + recording source).
  useEffect(() => {
    let raf = 0;
    const render = () => {
      raf = requestAnimationFrame(render);
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;
      const o = optsRef.current;
      const t = o.player.clock.getTime();
      // Scene source: the real <video>, else the live YouTube tab capture, else the poster.
      const sceneEl =
        o.player.mode === "video" ? o.player.videoRef.current : (captureRef.current?.video ?? posterRef.current);
      const idx = findActiveCueIndex(o.cues, t);
      const cue = idx >= 0 ? o.cues[idx]! : null;
      drawFrame(ctx, {
        layout: o.layout,
        scene: sourceFrom(sceneEl),
        camera: sourceFrom(o.camera),
        mirrorCamera: o.mirror,
        line: cue,
        t,
      });

      if (phaseRef.current === "recording") {
        const secs = (performance.now() - startedAtRef.current) / 1000;
        setElapsed(Math.floor(secs));
        const m = o.player.getMedia();
        // YouTube is paused a moment before its end (end-screen guard), so allow some slack.
        const ended = m ? m.paused && t >= o.player.duration - 0.6 : false;
        if (ended || secs > MAX_RECORDING_SEC) stop();
      }
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [stop]);

  /** `capture`: a tab capture obtained in the same click, before React has re-rendered. */
  const start = useCallback(async (fromTime: number, capture?: TabCapture | null) => {
    if (phaseRef.current === "countdown" || phaseRef.current === "recording") return;
    const o = optsRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (capture) captureRef.current = capture;
    setError(null);
    if (recording) URL.revokeObjectURL(recording.url);
    setRecording(null);

    try {
      // Must run inside the click gesture so the AudioContext can start.
      mixRef.current?.dispose();
      mixRef.current = await createAudioMix({
        sceneEl: o.player.mode === "video" ? o.player.videoRef.current : null,
        sceneStream: o.player.mode === "video" ? null : (captureRef.current?.audio ?? null),
        micStream: o.micStream,
      });
    } catch (err) {
      setError(`Audio setup failed: ${err instanceof Error ? err.message : String(err)}`);
      return;
    }

    prevRateRef.current = o.player.rate;
    o.player.pause();
    o.player.setRate(1);
    o.player.seek(fromTime, "record");

    // 3-2-1
    setPhaseBoth("countdown");
    let cancelled = false;
    cancelCountdown.current = () => {
      cancelled = true;
    };
    for (const n of [3, 2, 1]) {
      setCount(n);
      await sleep(1000);
      if (cancelled) return;
    }
    cancelCountdown.current = null;

    const stream = new MediaStream([
      ...canvas.captureStream(OUT_FPS).getVideoTracks(),
      ...mixRef.current.stream.getAudioTracks(),
    ]);
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        ...(o.mimeType ? { mimeType: o.mimeType } : {}),
        videoBitsPerSecond: 8_000_000,
        audioBitsPerSecond: 160_000,
      });
    } catch (err) {
      setPhaseBoth("idle");
      setError(`Recording isn't supported here: ${err instanceof Error ? err.message : String(err)}`);
      return;
    }

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = () => setError("The recorder hit an error. Try again.");
    recorder.onstop = () => {
      stream.getVideoTracks().forEach((t) => t.stop());
      mixRef.current?.dispose();
      mixRef.current = null;
      const type = (recorder.mimeType || o.mimeType || "video/webm").split(";")[0]!;
      const blob = new Blob(chunks, { type });
      if (blob.size === 0) {
        setError("Nothing was recorded. Try again.");
        setPhaseBoth("idle");
        return;
      }
      setRecording({
        blob,
        url: URL.createObjectURL(blob),
        mimeType: type,
        durationSec: (performance.now() - startedAtRef.current) / 1000,
      });
      setPhaseBoth("done");
    };

    recorderRef.current = recorder;
    recorder.start(1000);
    startedAtRef.current = performance.now();
    setElapsed(0);
    setPhaseBoth("recording");
    await o.player.play();
  }, [recording]);

  const reset = useCallback(() => {
    if (recording) URL.revokeObjectURL(recording.url);
    setRecording(null);
    setPhaseBoth("idle");
  }, [recording]);

  // Clean up on unmount.
  useEffect(
    () => () => {
      cancelCountdown.current?.();
      const rec = recorderRef.current;
      if (rec && rec.state !== "inactive") {
        rec.onstop = null;
        rec.stop();
      }
      mixRef.current?.dispose();
    },
    [],
  );

  return { canvasRef, phase, count, elapsed, recording, error, start, stop, reset, width: OUT_W, height: OUT_H };
}
