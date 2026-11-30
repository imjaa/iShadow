import { motion } from "framer-motion";
import { type KeyboardEvent, useId, useRef } from "react";
import { motion as tokens } from "@ishadow/ui-tokens";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T> {
  value: T;
  label: React.ReactNode;
  title?: string;
}

/**
 * Radio group with a sliding pill. Keyboard: one tab stop; arrows / Home / End
 * move the selection (WAI-ARIA radio group pattern).
 */
export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
  className,
  size = "default",
  "aria-label": ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegmentedOption<T>[];
  className?: string;
  size?: "sm" | "default";
  "aria-label"?: string;
}) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = Math.max(0, options.findIndex((o) => o.value === value));

  const onKeyDown = (e: KeyboardEvent) => {
    const last = options.length - 1;
    const next =
      e.key === "ArrowRight" || e.key === "ArrowDown" ? (selected === last ? 0 : selected + 1)
      : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (selected === 0 ? last : selected - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (next < 0) return;
    e.preventDefault();
    e.stopPropagation(); // don't trigger page shortcuts (← → jump lines on the scene page)
    onChange(options[next]!.value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={cn("inline-flex rounded-md border border-glass bg-black/30 p-0.5", className)}
    >
      {options.map((o, i) => {
        const active = i === selected;
        return (
          <button
            key={String(o.value)}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative rounded-sm font-medium tabular-nums transition-colors duration-fast focus-visible:ring-offset-0",
              size === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-sm",
              active ? "text-void" : "text-steel-300 hover:text-steel-50",
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-sm bg-ember-500 shadow-[0_0_14px_-4px_theme(colors.ember.500/70%)]"
                transition={{ type: "spring", ...tokens.spring }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
