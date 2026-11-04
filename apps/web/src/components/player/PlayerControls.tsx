import { Pause, Play } from "lucide-react";
import { formatTime, type CueLine } from "@shadowspeak/shared";
import { PLAYBACK_RATES, type PlayerHandle } from "@/hooks/usePlayer";
import { useClock } from "@/lib/playback-clock";
import { Dropdown } from "@/components/ui/dropdown";
import { Scrubber } from "./Scrubber";

function TimeReadout({ player }: { player: PlayerHandle }) {
  const sec = useClock(player.clock, (t) => Math.floor(t));
  return (
    <span className="shrink-0 font-mono text-[13px] tabular-nums text-steel-200">
      {formatTime(sec)} <span className="text-steel-600">/</span> <span className="text-steel-400">{formatTime(player.duration)}</span>
    </span>
  );
}

/** Control bar under the video: play · time · scrubber · speed. */
export function PlayerControls({ player, cues }: { player: PlayerHandle; cues: CueLine[] }) {
  const label = player.isPlaying ? "Pause (Space)" : "Play (Space)";
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4">
      <button
        type="button"
        onClick={player.toggle}
        aria-label={label}
        title={label}
        className="grid size-9 shrink-0 place-items-center rounded-full text-steel-50 transition-colors hover:bg-white/[0.08] active:scale-95"
      >
        {player.isPlaying ? <Pause className="size-5 fill-current" /> : <Play className="ml-0.5 size-5 fill-current" />}
      </button>
      <TimeReadout player={player} />
      <Scrubber className="min-w-0 flex-1" clock={player.clock} duration={player.duration} cues={cues} onSeek={(t) => player.seek(t)} />
      <Dropdown
        aria-label="Playback speed"
        align="end"
        value={player.rate}
        onChange={player.setRate}
        options={PLAYBACK_RATES.map((r) => ({ value: r, label: `${r}×` }))}
      />
    </div>
  );
}
