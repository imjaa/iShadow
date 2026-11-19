import { motion, useReducedMotion } from "framer-motion";
import { type KeyboardEvent, useRef } from "react";
import { colors } from "@ishadow/ui-tokens";
import type { DuetLayout } from "@/recording/compositor";
import { cn } from "@/lib/utils";

const LAYOUTS: { value: DuetLayout; label: string; hint: string }[] = [
  { value: "split", label: "Split", hint: "Scene on top, you below" },
  { value: "pip", label: "Picture-in-picture", hint: "You in a corner bubble" },
];

/** Miniature 9:16 frame: grey = scene, ember = you. Selected previews breathe gently. */
function Preview({ layout, active }: { layout: DuetLayout; active: boolean }) {
  const you = active ? colors.ember[500] : colors.steel[500];
  const reduce = useReducedMotion();
  const breathe = active && !reduce;
  return (
    <svg viewBox="0 0 36 64" className="h-16 w-9 shrink-0" aria-hidden>
      <rect x="0.5" y="0.5" width="35" height="63" rx="5" fill={colors.night} stroke={colors.steel[600]} />
      {layout === "split" ? (
        <>
          <rect x="3" y="3" width="30" height="28" rx="2.5" fill={colors.steel[700]} />
          {/* scene "subtitle" line */}
          <rect x="8" y="24" width="20" height="2" rx="1" fill={colors.steel[400]} opacity=".7" />
          <motion.rect
            x="3"
            y="33"
            width="30"
            height="28"
            rx="2.5"
            fill={you}
            initial={false}
            animate={{ opacity: breathe ? [0.7, 1, 0.7] : active ? 1 : 0.5 }}
            transition={breathe ? { duration: 2.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
          />
        </>
      ) : (
        <>
          <rect x="3" y="3" width="30" height="58" rx="2.5" fill={colors.steel[700]} />
          <rect x="8" y="50" width="20" height="2" rx="1" fill={colors.steel[400]} opacity=".7" />
          <motion.circle
            cx="25"
            cy="12"
            r="6"
            fill={you}
            stroke={colors.night}
            strokeWidth="1"
            initial={false}
            animate={{ r: breathe ? [6, 6.8, 6] : 6, opacity: active ? 1 : 0.5 }}
            transition={breathe ? { duration: 2.4, repeat: Infinity, ease: "easeInOut" } : { duration: 0.2 }}
          />
        </>
      )}
    </svg>
  );
}

export function LayoutPicker({ value, onChange, disabled }: { value: DuetLayout; onChange: (l: DuetLayout) => void; disabled?: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = Math.max(0, LAYOUTS.findIndex((l) => l.value === value));

  // Radio group keyboard pattern: arrows move the selection.
  const onKeyDown = (e: KeyboardEvent) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const next = (selected + (e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1) + LAYOUTS.length) % LAYOUTS.length;
    onChange(LAYOUTS[next]!.value);
    refs.current[next]?.focus();
  };

  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Layout" onKeyDown={onKeyDown}>
      {LAYOUTS.map((l, i) => {
        const active = i === selected;
        return (
          <button
            key={l.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange(l.value)}
            className={cn(
              "flex items-center gap-3 rounded-lg border p-2.5 text-left transition-[border-color,background-color,box-shadow] duration-fast disabled:opacity-40",
              active
                ? "border-ember-500/60 bg-ember-500/[0.07] shadow-[0_0_0_1px] shadow-ember-500/30"
                : "border-glass bg-white/[0.02] hover:border-glass-hover hover:bg-white/[0.04]",
            )}
          >
            <Preview layout={l.value} active={active} />
            <span className="min-w-0">
              <span className="block text-sm font-medium text-steel-100">{l.label}</span>
              <span className="block text-xs leading-tight text-steel-400">{l.hint}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
