import { AnimatePresence, motion } from "framer-motion";
import { Keyboard } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface Shortcut {
  keys: string[];
  label: string;
}

const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-grid h-6 min-w-6 place-items-center rounded-sm border border-white/10 bg-white/[0.04] px-1.5 font-mono text-xs text-steel-200 shadow-[inset_0_-1px_0_theme(colors.white/6%)]",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

/** Keyboard cheatsheet. Opens from the header button or the `?` key; Esc / outside click closes. */
export function ShortcutsPopover({ shortcuts }: { shortcuts: Shortcut[] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const all = [...shortcuts, { keys: ["?"], label: "Show shortcuts" }];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "?" && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "Escape" && open) {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => open && !rootRef.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative hidden md:block">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Keyboard shortcuts"
        aria-expanded={open}
        aria-controls={panelId}
        title="Keyboard shortcuts (?)"
        className={cn(
          "grid size-10 place-items-center rounded-md text-steel-300 transition-colors duration-fast hover:bg-white/[0.06] hover:text-steel-50",
          open && "bg-white/[0.06] text-steel-50",
        )}
      >
        <Keyboard className="size-[18px]" aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label="Keyboard shortcuts"
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] } }}
            exit={{ opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.14 } }}
            className="absolute right-0 top-12 z-dropdown w-72 origin-top-right rounded-xl border border-white/[0.12] border-t-white/[0.22] bg-night/85 p-2 shadow-raised backdrop-blur-xl"
          >
            <p className="px-2 pb-2 pt-1 font-display text-lg tracking-display text-steel-50">Shortcuts</p>
            <ul className="space-y-0.5">
              {all.map((s) => (
                <li key={s.label} className="flex items-center justify-between gap-4 rounded-md px-2 py-1.5 text-sm text-steel-200">
                  {s.label}
                  <span className="flex gap-1">
                    {s.keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
