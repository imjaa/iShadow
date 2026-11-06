import { Repeat } from "lucide-react";
import { PAUSE_OPTIONS, REPEAT_OPTIONS, type LoopHandle } from "@/hooks/useLoopLine";
import { cn } from "@/lib/utils";
import { Dropdown } from "./ui/dropdown";

const Divider = () => <span aria-hidden className="mx-1 hidden h-6 w-px bg-white/[0.08] sm:block" />;

/** Practice toolbar: loop toggle · repeat count · pause after each repeat. */
export function LoopControls({ loop, disabled }: { loop: LoopHandle; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <button
        type="button"
        onClick={loop.toggle}
        disabled={disabled}
        aria-pressed={loop.enabled}
        title="Loop the current line (L)"
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-all active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40",
          loop.enabled
            ? "bg-ember-500 text-void shadow-ember hover:bg-ember-400"
            : "border border-white/[0.08] bg-white/[0.04] text-steel-100 hover:border-white/15 hover:bg-white/[0.07]",
        )}
      >
        <Repeat className="size-4" />
        Loop line
        <kbd className={cn("rounded border px-1 font-mono text-[10px] leading-4", loop.enabled ? "border-void/30" : "border-white/10 text-steel-500")}>
          L
        </kbd>
      </button>

      <Divider />

      <Dropdown
        label="Repeat"
        aria-label="Repeat count"
        value={loop.repeats}
        onChange={loop.setRepeats}
        options={REPEAT_OPTIONS.map((n) => ({ value: n, label: Number.isFinite(n) ? `${n}×` : "∞" }))}
      />

      <Dropdown
        label="Pause"
        aria-label="Pause after each repeat"
        value={loop.pause}
        onChange={loop.setPause}
        options={PAUSE_OPTIONS.map((p) => ({
          value: p,
          label: p === "auto" ? "Auto" : p === 0 ? "Off" : `${p}s`,
          hint: p === "auto" ? "as long as the line" : undefined,
        }))}
      />
    </div>
  );
}
