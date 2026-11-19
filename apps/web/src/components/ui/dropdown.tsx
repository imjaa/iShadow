import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface DropdownOption<T> {
  value: T;
  label: ReactNode;
  /** Optional secondary text shown in the menu only. */
  hint?: string;
}

/**
 * Compact select (label + value + chevron) with a floating menu.
 * Closes on outside click / Escape / Tab; menu can open above or below.
 * Keyboard: ↑/↓ on the trigger opens it; ↑/↓/Home/End move between options;
 * focus returns to the trigger on close.
 */
export function Dropdown<T extends string | number>({
  value,
  onChange,
  options,
  label,
  "aria-label": ariaLabel,
  side = "top",
  align = "start",
  disabled,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: DropdownOption<T>[];
  /** Muted prefix inside the trigger, e.g. "Speed". */
  label?: string;
  "aria-label": string;
  side?: "top" | "bottom";
  align?: "start" | "end";
  disabled?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listId = useId();
  const current = options.find((o) => o.value === value);
  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  // Move focus to the selected option when the menu opens.
  useEffect(() => {
    if (open) requestAnimationFrame(() => optionRefs.current[selectedIndex]?.focus());
  }, [open, selectedIndex]);

  const onTriggerKeyDown = (e: ReactKeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(true);
    }
  };

  const onListKeyDown = (e: ReactKeyboardEvent) => {
    const items = optionRefs.current;
    const at = items.findIndex((el) => el === document.activeElement);
    const last = options.length - 1;
    const next =
      e.key === "ArrowDown" ? (at >= last ? 0 : at + 1)
      : e.key === "ArrowUp" ? (at <= 0 ? last : at - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : -1;
    if (e.key === "Tab") return close(false);
    if (next < 0) return;
    e.preventDefault();
    e.stopPropagation();
    items[next]?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("relative", className)} onClick={(e) => e.stopPropagation()}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onKeyDown={onTriggerKeyDown}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-md border border-white/[0.08] bg-black/30 pl-3 pr-2.5 text-sm transition-colors duration-fast",
          "hover:border-white/15 hover:bg-white/[0.04] disabled:pointer-events-none disabled:opacity-40",
          open && "border-white/20 bg-white/[0.06]",
        )}
      >
        {label && <span className="text-steel-400">{label}</span>}
        <span className="font-medium tabular-nums text-steel-50">{current?.label}</span>
        <ChevronDown className={cn("size-3.5 text-steel-400 transition-transform duration-200", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            onKeyDown={onListKeyDown}
            initial={{ opacity: 0, y: side === "top" ? 6 : -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }}
            exit={{ opacity: 0, y: side === "top" ? 4 : -4, scale: 0.97, transition: { duration: 0.14, ease: [0.65, 0, 0.35, 1] } }}
            className={cn(
              "absolute z-dropdown min-w-full rounded-lg border border-white/[0.08] bg-iron/95 p-1 shadow-raised backdrop-blur-xl",
              side === "top" ? "origin-bottom" : "origin-top",
              side === "top" ? "bottom-full mb-2" : "top-full mt-2",
              align === "start" ? "left-0" : "right-0",
            )}
          >
            {options.map((o, i) => {
              const selected = o.value === value;
              return (
                <li key={String(o.value)} role="option" aria-selected={selected}>
                  <button
                    ref={(el) => {
                      optionRefs.current[i] = el;
                    }}
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      onChange(o.value);
                      close();
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 whitespace-nowrap rounded-md px-2.5 py-1.5 text-left text-sm tabular-nums transition-colors duration-fast focus-visible:bg-white/[0.06] focus-visible:ring-offset-0",
                      selected ? "text-ember-400" : "text-steel-200 hover:bg-white/[0.06] hover:text-steel-50",
                    )}
                  >
                    <span className="flex-1">
                      {o.label}
                      {o.hint && <span className="ml-2 text-xs text-steel-400">{o.hint}</span>}
                    </span>
                    <Check className={cn("size-3.5", selected ? "opacity-100" : "opacity-0")} />
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
