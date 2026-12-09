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
  pill = false,
  "aria-label": ariaLabel,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SegmentedOption<T>[];
  className?: string;
  size?: "sm" | "default";
  pill?: boolean;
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
      className={cn(
        "inline-flex border border-white/[0.08] bg-void/70 shadow-[inset_0_1px_2px_rgba(0,0,0,0.45)]",
        pill ? "rounded-full p-1" : "rounded-md p-0.5",
        className,
      )}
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
              "relative font-medium tabular-nums transition-colors duration-fast focus-visible:ring-offset-0",
              pill ? "rounded-full" : "rounded-sm",
              size === "sm" ? "h-7 px-2.5 text-xs" : pill ? "h-8 px-3.5 text-[13px]" : "h-8 px-3 text-sm",
              active ? "text-void font-semibold" : "text-steel-300 hover:text-steel-50",
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className={cn(
                  "absolute inset-0 bg-gradient-to-b from-ember-400 to-ember-500 shadow-[0_1px_12px_-2px_theme(colors.ember.500/65%),inset_0_1px_0_rgba(255,255,255,0.28)]",
                  pill ? "rounded-full" : "rounded-sm",
                )}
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
