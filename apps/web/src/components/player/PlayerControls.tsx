import { Pause, Play } from "lucide-react";
import { formatTime, type CueLine } from "@ishadow/shared";
import { PLAYBACK_RATES, type PlayerHandle } from "@/hooks/usePlayer";
import type { LoopHandle } from "@/hooks/useLoopLine";
import { useClock } from "@/lib/playback-clock";
import { sceneEndTime } from "@/hooks/useSceneEnd";
import { Dropdown } from "@/components/ui/dropdown";
import { Segmented } from "@/components/ui/segmented";
import { Scrubber } from "./Scrubber";

function TimeReadout({ player, end }: { player: PlayerHandle; end: number }) {
  const sec = useClock(player.clock, (t) => Math.floor(t));
  return (
    <span className="shrink-0 font-mono text-sm tabular-nums text-steel-200">
      {formatTime(sec)} <span className="text-steel-500">/</span> <span className="text-steel-400">{formatTime(end)}</span>
    </span>
  );
}

const rateLabel = (r: number) => `${r}×`;

/** Control bar under the video: play · time · scrubber · speed. */
export function PlayerControls({ player, cues, loop }: { player: PlayerHandle; cues: CueLine[]; loop?: LoopHandle }) {
  const label = player.isPlaying ? "Pause (Space)" : "Play (Space)";
  const loopCue = loop?.enabled && loop.status ? cues[loop.status.cueIndex] : undefined;
  // The scene ends a few seconds after the last line; any outro is hidden from the timeline.
  const end = sceneEndTime(cues, player.duration);
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4">
      <button
        type="button"
        onClick={player.toggle}
        aria-label={label}
        title={label}
        className="grid size-10 shrink-0 place-items-center rounded-full text-steel-50 transition-[background-color,transform] duration-fast hover:bg-white/[0.08] active:scale-95"
      >
        {player.isPlaying ? <Pause className="size-5 fill-current" aria-hidden /> : <Play className="ml-0.5 size-5 fill-current" aria-hidden />}
      </button>
      <TimeReadout player={player} end={end} />
      <Scrubber
        className="min-w-0 flex-1"
        clock={player.clock}
        duration={end}
        cues={cues}
        loopRange={loopCue ? [loopCue.start, loopCue.end] : null}
        onSeek={(t) => player.seek(t)}
      />
      {/* Speed: buttons where there's room, a compact menu on phones. */}
      <Segmented
        size="sm"
        aria-label="Playback speed"
        value={player.rate}
        onChange={player.setRate}
        options={PLAYBACK_RATES.map((r) => ({ value: r, label: rateLabel(r), title: `Speed ${rateLabel(r)}` }))}
        className="hidden shrink-0 md:inline-flex"
      />
      <Dropdown
        aria-label="Playback speed"
        align="end"
        value={player.rate}
        onChange={player.setRate}
        options={PLAYBACK_RATES.map((r) => ({ value: r, label: rateLabel(r) }))}
        className="md:hidden"
      />
    </div>
  );
}
