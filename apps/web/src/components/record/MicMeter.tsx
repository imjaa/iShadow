import { MicOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const SILENCE_RMS = 0.008;
const SILENCE_MS = 2500;
/** Linear RMS → 0..1 meter position on a dB scale (-60 dBFS = empty, 0 dBFS = full). */
const toLevel = (rms: number) => Math.min(1, Math.max(0, (20 * Math.log10(Math.max(rms, 1e-6)) + 60) / 60));

/**
 * Live microphone level, so you can see your voice registering before recording.
 * The bar is a fixed green → amber → red gradient revealed up to the current level,
 * with a short peak-hold tick. Flags a mic that stays silent.
 * Updates via refs (no React re-render per frame).
 */
export function MicMeter({ stream, className }: { stream: MediaStream | null; className?: string }) {
  const meterRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLDivElement>(null);
  const peakRef = useRef<HTMLDivElement>(null);
  const [silent, setSilent] = useState(false);

  useEffect(() => {
    setSilent(false);
    if (!stream || stream.getAudioTracks().length === 0) return;
    let raf = 0;
    let ctx: AudioContext | null = null;
    let quietSince = performance.now();
    let peak = 0;
    let peakAt = 0;
    let lastAria = 0;
    let wasSilent = false;
    let cancelled = false;

    (async () => {
      try {
        ctx = new AudioContext();
        if (ctx.state === "suspended") await ctx.resume().catch(() => {});
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.6;
        ctx.createMediaStreamSource(stream).connect(analyser); // analyser only: never to speakers
        const buf = new Float32Array(analyser.fftSize);
        const tick = () => {
          if (cancelled) return;
          analyser.getFloatTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += v * v;
          const rms = Math.sqrt(sum / buf.length);
          const level = toLevel(rms);
          const now = performance.now();

          if (level >= peak || now - peakAt > 1200) {
            peak = level;
            peakAt = now;
          }
          if (coverRef.current) coverRef.current.style.transform = `scaleX(${1 - level})`;
          if (peakRef.current) {
            peakRef.current.style.left = `${peak * 100}%`;
            peakRef.current.style.opacity = peak > 0.05 ? "1" : "0";
          }
          // Screen readers: update the value ~4×/s, not every frame.
          if (meterRef.current && now - lastAria > 250) {
            meterRef.current.setAttribute("aria-valuenow", String(Math.round(level * 100)));
            lastAria = now;
          }

          if (rms > SILENCE_RMS) quietSince = now;
          const isSilent = now - quietSince > SILENCE_MS;
          if (isSilent !== wasSilent) setSilent((wasSilent = isSilent));
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        /* metering is best-effort */
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      void ctx?.close();
    };
  }, [stream]);

  return (
    <div className={className}>
      <div
        ref={meterRef}
        role="meter"
        aria-label="Microphone level"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        className="relative h-2 overflow-hidden rounded-full bg-gradient-to-r from-moss via-ember-400 via-[70%] to-blood"
      >
        {/* Unlit part of the bar, shrinking from the right as the level rises. */}
        <div ref={coverRef} className="absolute inset-0 origin-right bg-slate" style={{ transform: "scaleX(1)" }} />
        <div ref={peakRef} aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-full bg-steel-50 opacity-0 transition-opacity duration-fast" />
      </div>
      {/* Scale marks: −18 dB sits at 70% of a 60 dB range. */}
      <div className="relative mt-1 h-4 font-mono text-xs text-steel-400" aria-hidden>
        <span className="absolute left-0">−60</span>
        <span className="absolute left-[70%] -translate-x-1/2">−18</span>
        <span className="absolute right-0">0 dB</span>
      </div>
      <p className={cn("mt-1 flex items-center gap-1.5 text-xs", silent ? "text-ember-400" : "text-steel-400")} aria-live="polite">
        {silent && <MicOff className="size-3.5 shrink-0" aria-hidden />}
        {silent ? "No sound from this microphone. Speak, or pick another one above." : "Speak to check your level. Aim for amber on loud words."}
      </p>
    </div>
  );
}
