import { useRef, useState } from "react";
import { type CueLine, formatTime } from "@ishadow/shared";
import { useClock, type PlaybackClock } from "@/lib/playback-clock";
import { cn } from "@/lib/utils";

const KEY_STEP_SEC = 5;

/**
 * Custom scrubber: pointer-driven, with tick marks at line starts, a hover time
 * bubble, and the looping line's range in frost. Keyboard: PageUp/PageDown or
 * ↑/↓ seek ±5 s, Home/End jump (← → stay global line navigation).
 */
export function Scrubber({
  clock,
  duration,
  cues,
  loopRange,
  onSeek,
  className,
}: {
  clock: PlaybackClock;
  duration: number;
  cues: CueLine[];
  /** [start, end] of the looping line, in seconds. */
  loopRange?: readonly [number, number] | null;
  onSeek: (t: number) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const progress = useClock(clock, (t) => (duration > 0 ? Math.min(1, t / duration) : 0));
  const pct = (sec: number) => `${(duration > 0 ? Math.min(1, Math.max(0, sec / duration)) : 0) * 100}%`;

  const ratioAt = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };
  const now = progress * duration;

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(now)}
      aria-valuetext={`${formatTime(now)} of ${formatTime(duration)}`}
      className={cn("group relative flex h-6 cursor-pointer touch-none items-center rounded-sm focus-visible:ring-offset-0", className)}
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
        const step =
          e.key === "PageUp" || e.key === "ArrowUp" ? KEY_STEP_SEC
          : e.key === "PageDown" || e.key === "ArrowDown" ? -KEY_STEP_SEC
          : null;
        if (step !== null) {
          e.preventDefault();
          onSeek(Math.min(duration, Math.max(0, now + step)));
        } else if (e.key === "Home") {
          e.preventDefault();
          onSeek(0);
        } else if (e.key === "End") {
          e.preventDefault();
          onSeek(duration);
        }
      }}
    >
      {/* Track */}
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-steel-700 transition-[height] duration-fast group-hover:h-1.5 group-focus-visible:h-1.5">
        {loopRange && duration > 0 && (
          <div
            className="absolute inset-y-0 bg-frost/35"
            style={{ left: pct(loopRange[0]), width: `calc(${pct(loopRange[1])} - ${pct(loopRange[0])})` }}
          />
        )}
        {hover !== null && <div className="absolute inset-y-0 left-0 bg-white/15" style={{ width: `${hover * 100}%` }} />}
        <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-ember-600 to-ember-400" style={{ width: `${progress * 100}%` }} />
      </div>

      {/* Line-start ticks */}
      {duration > 0 &&
        cues.map((c) => (
          <span
            key={c.id}
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-1/2 h-2 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-sm",
              c.start <= now ? "bg-ember-300/60" : "bg-steel-500",
            )}
            style={{ left: pct(c.start) }}
          />
        ))}

      {/* Hover time bubble */}
      {hover !== null && duration > 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-full mb-1.5 -translate-x-1/2 rounded-sm border border-glass bg-iron px-1.5 py-0.5 font-mono text-xs tabular-nums text-steel-100 shadow-raised"
          style={{ left: `${hover * 100}%` }}
        >
          {formatTime(hover * duration)}
        </span>
      )}

      {/* Thumb */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-steel-50 shadow-[0_0_0_4px_theme(colors.ember.500/25%)] transition-transform duration-fast",
          dragging ? "scale-110" : "scale-0 group-hover:scale-100 group-focus-visible:scale-100",
        )}
        style={{ left: `${progress * 100}%` }}
      />
    </div>
  );
}
