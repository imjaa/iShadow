import { memo } from "react";
import { Check, Repeat } from "lucide-react";
import type { CueLine } from "@shadowspeak/shared";
import { formatTime } from "@shadowspeak/shared";
import type { PlaybackClock } from "@/lib/playback-clock";
import { cn } from "@/lib/utils";
import { KaraokeWords } from "./KaraokeWords";

export type LineState = "past" | "current" | "upcoming";

export const SubtitleLine = memo(function SubtitleLine({
  cue,
  index,
  state,
  clock,
  loopLabel,
  practiced = false,
  onSelect,
}: {
  cue: CueLine;
  index: number;
  state: LineState;
  clock: PlaybackClock;
  /** e.g. "2/3" when this line is looping. */
  loopLabel?: string;
  /** Practiced in an earlier session: shows a small check. */
  practiced?: boolean;
  onSelect: (index: number) => void;
}) {
  const current = state === "current";
  return (
    <button
      type="button"
      data-index={index}
      onClick={() => onSelect(index)}
      className={cn(
        "group relative block w-full rounded-lg px-4 py-2.5 text-left transition-all duration-300 ease-out",
        "hover:bg-white/[0.03] focus-visible:ring-offset-0",
        current ? "py-4" : "",
      )}
    >
      {practiced && !current && (
        <Check className="absolute right-3 top-3 size-3.5 text-emerald-400/70" aria-label="Practiced" />
      )}
      {current && (
        <span className="absolute inset-y-3 left-0 w-[3px] rounded-full bg-gradient-to-b from-ember-400 to-ember-600 shadow-[0_0_12px_rgba(255,138,31,.6)]" />
      )}
      <span
        className={cn(
          "block font-medium leading-snug transition-all duration-300 ease-out",
          current && "text-[22px] text-steel-50 sm:text-2xl lg:text-[28px] lg:leading-[1.25]",
          state === "past" && "text-base text-steel-500 sm:text-lg",
          state === "upcoming" && "text-base text-steel-400/80 sm:text-lg",
          !current && "group-hover:text-steel-200",
        )}
      >
        {current ? <KaraokeWords cue={cue} clock={clock} /> : cue.text}
      </span>
      <span
        className={cn(
          "mt-1 flex items-center gap-2 font-mono text-[10px] tabular-nums tracking-wide text-steel-600 transition-opacity",
          current || loopLabel ? "opacity-100" : "opacity-0 group-hover:opacity-100",
        )}
      >
        {formatTime(cue.start)}
        {cue.speaker && <span className="uppercase">· {cue.speaker}</span>}
        {loopLabel && (
          <span className="inline-flex items-center gap-1 rounded-full bg-ember-500/15 px-1.5 py-px text-ember-400">
            <Repeat className="size-2.5" /> {loopLabel}
          </span>
        )}
      </span>
    </button>
  );
});
