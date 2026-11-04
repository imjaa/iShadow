import { useRef, useState } from "react";
import type { CueLine } from "@shadowspeak/shared";
import { useClock, type PlaybackClock } from "@/lib/playback-clock";
import { cn } from "@/lib/utils";

/** Custom scrubber: pointer-driven, with tick marks at line starts. */
export function Scrubber({
  clock,
  duration,
  cues,
  onSeek,
  className,
}: {
  clock: PlaybackClock;
  duration: number;
  cues: CueLine[];
  onSeek: (t: number) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const progress = useClock(clock, (t) => (duration > 0 ? Math.min(1, t / duration) : 0));

  const ratioAt = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(progress * duration)}
      className={cn("group relative flex h-5 cursor-pointer touch-none items-center", className)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        onSeek(ratioAt(e.clientX) * duration);
      }}
      onPointerMove={(e) => {
        setHover(ratioAt(e.clientX));
        if (dragging) onSeek(ratioAt(e.clientX) * duration);
      }}
      onPointerUp={() => setDragging(false)}
      onPointerCancel={() => setDragging(false)}
      onPointerLeave={() => setHover(null)}
      onKeyDown={(e) => {
        // ←/→ are line navigation globally; give the slider its own keys.
        if (e.key === "Home") onSeek(0);
        if (e.key === "End") onSeek(duration);
      }}
    >
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/15 transition-[height] group-hover:h-1.5">
        {hover !== null && <div className="absolute inset-y-0 left-0 bg-white/15" style={{ width: `${hover * 100}%` }} />}
        <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-ember-600 to-ember-400" style={{ width: `${progress * 100}%` }} />
      </div>
      {duration > 0 &&
        cues.map((c) => (
          <span
            key={c.id}
            className="pointer-events-none absolute top-1/2 h-2 w-px -translate-y-1/2 bg-white/30"
            style={{ left: `${(c.start / duration) * 100}%` }}
          />
        ))}
      <span
        className={cn(
          "pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-steel-50 shadow-[0_0_0_4px_rgba(255,138,31,.25)] transition-transform",
          dragging ? "scale-110" : "scale-0 group-hover:scale-100",
        )}
        style={{ left: `${progress * 100}%` }}
      />
    </div>
  );
}
