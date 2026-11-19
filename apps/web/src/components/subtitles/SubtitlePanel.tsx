import { useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";
import { type CueLine, findCurrentCueIndex } from "@ishadow/shared";
import { type PlaybackClock, useClock } from "@/lib/playback-clock";
import type { LoopStatus } from "@/hooks/useLoopLine";
import { cn } from "@/lib/utils";
import { type LineState, SubtitleLine } from "./SubtitleLine";

const USER_SCROLL_GRACE_MS = 4000;
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function SubtitlePanel({
  cues,
  clock,
  loading,
  error,
  loopStatus,
  loopRepeats,
  practiced,
  onSelect,
  className,
}: {
  cues: CueLine[];
  clock: PlaybackClock;
  loading?: boolean;
  error?: Error;
  loopStatus: LoopStatus | null;
  loopRepeats: number;
  /** Line indexes the user has practiced before (saved progress). */
  practiced?: ReadonlySet<number>;
  onSelect: (index: number) => void;
  className?: string;
}) {
  const currentIndex = useClock(clock, (t) => findCurrentCueIndex(cues, t));
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastUserScroll = useRef(0);

  // Keep the current line centred, unless the user scrolled in the last few seconds.
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || currentIndex < 0) return;
    if (performance.now() - lastUserScroll.current < USER_SCROLL_GRACE_MS) return;
    const raf = requestAnimationFrame(() => {
      const el = container.querySelector<HTMLElement>(`[data-index="${currentIndex}"]`);
      if (!el) return;
      const top = el.offsetTop - container.clientHeight / 2 + el.offsetHeight / 2;
      container.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? "auto" : "smooth" });
    });
    return () => cancelAnimationFrame(raf);
  }, [currentIndex]);

  const markUserScroll = () => {
    lastUserScroll.current = performance.now();
  };

  return (
    <div className={cn("relative flex min-h-0 flex-col", className)}>
      <div
        ref={scrollRef}
        onWheel={markUserScroll}
        onTouchMove={markUserScroll}
        onKeyDown={(e) => ["PageUp", "PageDown", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key) && markUserScroll()}
        aria-label="Script. Select a line to play from it"
        role="region"
        className="scrollbar-thin mask-fade-y relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-1 py-[30%] lg:py-[40%]"
      >
        {loading &&
          Array.from({ length: 6 }, (_, i) => (
            <div key={i} aria-hidden className="skeleton mx-4 my-4 h-5 rounded-sm" style={{ width: `${55 + ((i * 37) % 40)}%` }} />
          ))}
        {error && (
          <div className="mx-4 flex items-start gap-3 rounded-lg border border-blood/30 bg-blood/10 p-4 text-sm text-steel-200">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-blood" aria-hidden />
            <div>
              <p className="font-medium">Subtitles failed to load</p>
              <p className="text-steel-400">{error.message}</p>
            </div>
          </div>
        )}
        {!loading && !error && cues.length === 0 && <p className="px-4 text-sm text-steel-400">This scene has no subtitle lines.</p>}
        {cues.map((cue, i) => {
          const state: LineState = i < currentIndex ? "past" : i === currentIndex ? "current" : "upcoming";
          const loopLabel =
            loopStatus?.cueIndex === i
              ? `${Math.min(loopStatus.completed + 1, loopRepeats)}/${Number.isFinite(loopRepeats) ? loopRepeats : "∞"}`
              : undefined;
          return (
            <SubtitleLine key={cue.id} cue={cue} index={i} state={state} clock={clock} loopLabel={loopLabel} practiced={practiced?.has(i) ?? false} onSelect={onSelect} />
          );
        })}
      </div>
    </div>
  );
}
