import { AnimatePresence, motion } from "framer-motion";
import { Repeat } from "lucide-react";
import { PAUSE_OPTIONS, REPEAT_OPTIONS, type LoopHandle } from "@/hooks/useLoopLine";
import { cn } from "@/lib/utils";
import { Dropdown } from "./ui/dropdown";

const Divider = () => <span aria-hidden className="mx-1 hidden h-6 w-px bg-white/[0.08] sm:block" />;

/** Practice toolbar: loop toggle (shows the live repeat counter) · repeat count · pause after each repeat. */
export function LoopControls({ loop, disabled }: { loop: LoopHandle; disabled?: boolean }) {
  const s = loop.enabled ? loop.status : null;
  const total = Number.isFinite(loop.repeats) ? String(loop.repeats) : "∞";
  const current = s ? Math.min(s.completed + 1, Number.isFinite(loop.repeats) ? loop.repeats : Infinity) : null;

  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <button
        type="button"
        onClick={loop.toggle}
        disabled={disabled}
        aria-pressed={loop.enabled}
        title="Loop the current line (L)"
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-md px-3.5 text-sm font-medium transition-[background-color,border-color,box-shadow,transform] duration-fast active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40",
          loop.enabled
            ? "bg-ember-500 text-void shadow-ember hover:bg-ember-400"
            : "border border-white/[0.08] bg-white/[0.04] text-steel-100 hover:border-white/15 hover:bg-white/[0.07]",
        )}
      >
        <Repeat className="size-4" aria-hidden />
        {loop.enabled ? "Looping" : "Loop line"}
        {/* Iteration counter, e.g. "1 / 3" */}
        <AnimatePresence initial={false}>
          {current !== null && (
            <motion.span
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.14 } }}
              className="whitespace-nowrap font-mono font-semibold tabular-nums"
            >
              <span className="text-void/60">·</span> {current} <span className="text-void/60">/</span> {total}
            </motion.span>
          )}
        </AnimatePresence>
        <kbd className={cn("rounded-sm border px-1 font-mono text-xs leading-4", loop.enabled ? "border-void/30" : "border-white/10 text-steel-400")}>L</kbd>
      </button>
      <span className="sr-only" aria-live="polite">
        {current !== null ? `Repeat ${current} of ${total === "∞" ? "unlimited" : total}` : ""}
      </span>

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
