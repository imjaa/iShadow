import { type CueLine, getProgress } from "@ishadow/shared";
import { colors } from "@ishadow/ui-tokens";
import { type PlaybackClock, useClock } from "@/lib/playback-clock";
import { cn } from "@/lib/utils";

/**
 * Word-by-word highlight. It's the only part of the panel that re-renders every
 * frame, and only for the current line.
 */
export function KaraokeWords({ cue, clock }: { cue: CueLine; clock: PlaybackClock }) {
  const t = useClock(clock, (time) => time);
  const words = cue.words ?? [];
  if (words.length === 0) return <>{cue.text}</>;

  return (
    <>
      {words.map((w, i) => {
        const p = getProgress(w, t);
        const active = t >= w.start && t < w.end;
        const past = t >= w.end;
        return (
          <span key={i}>
            <span
              className={cn(
                "relative inline-block transition-[transform,color,text-shadow] duration-150",
                past && "text-steel-50",
                !past && !active && "text-steel-50/55",
                active && "-translate-y-[1px] [text-shadow:0_0_24px_theme(colors.ember.500/45%)]",
              )}
              style={
                active
                  ? {
                      // 8C = 55% alpha, same as the upcoming-word colour.
                      backgroundImage: `linear-gradient(90deg, ${colors.ember[400]} 0%, ${colors.ember[500]} ${p * 100}%, ${colors.steel[50]}8C ${p * 100}%)`,
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                      color: "transparent",
                    }
                  : undefined
              }
            >
              {w.text}
            </span>
            {i < words.length - 1 ? " " : null}
          </span>
        );
      })}
    </>
  );
}
