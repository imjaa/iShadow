import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Live input level for the microphone, so you can see your voice registering
 * before recording. Flags a mic that stays silent.
 */
export function MicMeter({ stream, className }: { stream: MediaStream | null; className?: string }) {
  const barRef = useRef<HTMLDivElement>(null);
  const [silent, setSilent] = useState(false);

  useEffect(() => {
    setSilent(false);
    if (!stream || stream.getAudioTracks().length === 0) return;
    let raf = 0;
    let ctx: AudioContext | null = null;
    let quietSince = performance.now();
    let cancelled = false;

    (async () => {
      try {
        ctx = new AudioContext();
        if (ctx.state === "suspended") await ctx.resume().catch(() => {});
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        ctx.createMediaStreamSource(stream).connect(analyser); // analyser only: never to speakers
        const buf = new Float32Array(analyser.fftSize);
        const tick = () => {
          if (cancelled) return;
          analyser.getFloatTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += v * v;
          const rms = Math.sqrt(sum / buf.length);
          if (barRef.current) barRef.current.style.transform = `scaleX(${Math.min(1, rms * 9)})`;
          if (rms > 0.008) quietSince = performance.now();
          setSilent(performance.now() - quietSince > 4000);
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
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]" role="meter" aria-label="Microphone level">
        <div
          ref={barRef}
          className={cn("h-full origin-left rounded-full transition-transform duration-75", silent ? "bg-steel-600" : "bg-moss")}
          style={{ transform: "scaleX(0)" }}
        />
      </div>
      <p className={cn("mt-1.5 text-[11px]", silent ? "text-ember-400" : "text-steel-500")}>
        {silent ? "No sound from this microphone. Speak, or pick another one above." : "Speak to check your mic level."}
      </p>
    </div>
  );
}
