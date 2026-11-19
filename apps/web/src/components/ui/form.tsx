import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, CheckCircle2, ChevronDown, Eye, EyeOff } from "lucide-react";
import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";

const inputClass =
  "h-11 w-full rounded-lg border bg-black/35 px-3.5 text-[15px] text-steel-50 placeholder:text-steel-600 transition-colors " +
  "focus:border-ember-500/70 focus:outline-none focus:ring-2 focus:ring-ember-500/20 disabled:opacity-50";

interface FieldProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  /** Right side of the label row (e.g. "Forgot password?"). */
  action?: ReactNode;
}

/** Labelled text input with inline validation message. Works with react-hook-form's register(). */
export const TextField = forwardRef<
  HTMLInputElement,
  FieldProps & InputHTMLAttributes<HTMLInputElement>
>(({ label, error, hint, action, className, type = "text", ...props }, ref) => {
  const id = useId();
  const [reveal, setReveal] = useState(false);
  const isPassword = type === "password";
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium text-steel-200">
          {label}
        </label>
        {action}
      </div>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          type={isPassword && reveal ? "text" : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={cn(
            inputClass,
            error ? "border-blood/70" : "border-white/[0.09]",
            isPassword && "pr-11",
          )}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-steel-400 hover:text-steel-200"
            aria-label={reveal ? "Hide password" : "Show password"}
          >
            {reveal ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-xs text-blood" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-steel-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
TextField.displayName = "TextField";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

/**
 * Labelled select with the app's own dropdown (a native <select> opens an OS-styled
 * list that ignores the theme). Use with react-hook-form's <Controller>.
 *
 * Keyboard (WAI-ARIA select-only combobox): ↓/↑/Enter/Space open; ↑/↓/Home/End move;
 * Enter/Space pick; Esc/Tab close; typing letters jumps to the next match.
 * Opens upward when there isn't room below.
 */
export function SelectMenu<T extends string>({
  label,
  error,
  hint,
  className,
  value,
  onChange,
  onBlur,
  options,
  placeholder = "Choose…",
  disabled,
  name,
}: FieldProps & {
  className?: string;
  value: T | "" | undefined | null;
  onChange: (value: T) => void;
  onBlur?: () => void;
  options: SelectOption<T>[];
  placeholder?: string;
  disabled?: boolean;
  name?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ text: "", at: 0 });
  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;

  const openMenu = (index = Math.max(0, selectedIndex)) => {
    if (disabled) return;
    const r = buttonRef.current?.getBoundingClientRect();
    setUp(!!r && window.innerHeight - r.bottom < 280 && r.top > window.innerHeight - r.bottom);
    setActive(index);
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) buttonRef.current?.focus();
    onBlur?.();
  };
  const pick = (i: number) => {
    const o = options[i];
    if (o) onChange(o.value);
    close();
  };

  // Outside click closes.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) =>
      !rootRef.current?.contains(e.target as Node) && close(false);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }); // re-bound each render so `close` sees fresh props

  // Focus the list on open; keep the active option scrolled into view.
  useEffect(() => {
    if (open) listRef.current?.focus();
  }, [open]);
  useEffect(() => {
    if (open)
      listRef.current
        ?.querySelector<HTMLElement>(`[data-i="${active}"]`)
        ?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const jumpTo = (key: string) => {
    const t = typeahead.current;
    const now = performance.now();
    t.text = now - t.at > 600 ? key : t.text + key;
    t.at = now;
    const q = t.text.toLowerCase();
    const from = q.length === 1 ? active + 1 : active;
    const order = [...options.slice(from), ...options.slice(0, from)];
    const hit = order.find((o) => o.label.toLowerCase().startsWith(q));
    if (hit) setActive(options.indexOf(hit));
  };

  const onButtonKey = (e: React.KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      openMenu(e.key === "ArrowUp" ? Math.max(0, selectedIndex - 1) : Math.max(0, selectedIndex));
    } else if (e.key.length === 1 && /\S/.test(e.key)) {
      openMenu();
      jumpTo(e.key);
    }
  };
  const onListKey = (e: React.KeyboardEvent) => {
    const last = options.length - 1;
    if (e.key === "ArrowDown") setActive((i) => Math.min(last, i + 1));
    else if (e.key === "ArrowUp") setActive((i) => Math.max(0, i - 1));
    else if (e.key === "Home") setActive(0);
    else if (e.key === "End") setActive(last);
    else if (e.key === "Enter" || e.key === " ") pick(active);
    else if (e.key === "Escape") {
      e.stopPropagation();
      close();
    } else if (e.key === "Tab") return close(false);
    else if (e.key.length === 1) jumpTo(e.key);
    else return;
    e.preventDefault();
  };

  return (
    <div ref={rootRef} className={className}>
      <label
        id={`${id}-label`}
        htmlFor={`${id}-btn`}
        className="mb-1.5 block text-sm font-medium text-steel-200"
      >
        {label}
      </label>
      {/* Button and list share a positioned box, so the list attaches to the button's
          edge whether it opens down or up (not to the hint/error text below). */}
      <div className="relative">
        <button
          ref={buttonRef}
          id={`${id}-btn`}
          name={name}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-labelledby={`${id}-label ${id}-btn`}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          disabled={disabled}
          onClick={() => (open ? close() : openMenu())}
          onKeyDown={onButtonKey}
          className={cn(
            inputClass,
            "flex items-center justify-between gap-2 text-left",
            error
              ? "border-blood/70"
              : open
                ? "border-ember-500/70 ring-2 ring-ember-500/20"
                : "border-white/[0.09] hover:border-white/15",
          )}
        >
          <span className={cn("truncate", !selected && "text-steel-400")}>
            {selected?.label ?? placeholder}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-steel-400 transition-transform duration-base",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>

        <AnimatePresence>
          {open && (
            <motion.ul
              ref={listRef}
              id={`${id}-list`}
              role="listbox"
              tabIndex={-1}
              aria-labelledby={`${id}-label`}
              aria-activedescendant={`${id}-opt-${active}`}
              onKeyDown={onListKey}
              initial={{ opacity: 0, y: up ? 6 : -6, scale: 0.98 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] },
              }}
              exit={{ opacity: 0, y: up ? 4 : -4, transition: { duration: 0.12 } }}
              className={cn(
                "scrollbar-thin absolute inset-x-0 z-dropdown max-h-64 overflow-y-auto overscroll-contain rounded-lg border border-white/[0.08] bg-iron/95 p-1 shadow-raised backdrop-blur-xl focus:outline-none focus-visible:ring-0",
                up ? "bottom-full mb-2 origin-bottom" : "top-full mt-2 origin-top",
              )}
            >
              {options.map((o, i) => {
                const isSelected = i === selectedIndex;
                return (
                  <li
                    key={o.value}
                    id={`${id}-opt-${i}`}
                    data-i={i}
                    role="option"
                    aria-selected={isSelected}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => pick(i)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-[15px] transition-colors duration-fast",
                      i === active ? "bg-white/[0.07] text-steel-50" : "text-steel-200",
                      isSelected && "text-ember-400",
                    )}
                  >
                    <span className="truncate">{o.label}</span>
                    {isSelected && <Check className="size-4 shrink-0" aria-hidden />}
                  </li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-xs text-blood" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-steel-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FormAlert({
  kind = "error",
  children,
}: {
  kind?: "error" | "success" | "info";
  children: ReactNode;
}) {
  const Icon = kind === "success" ? CheckCircle2 : AlertTriangle;
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm",
        kind === "error" && "border-blood/35 bg-blood/10 text-steel-100",
        kind === "success" && "border-emerald-500/30 bg-emerald-500/10 text-steel-100",
        kind === "info" && "border-white/10 bg-white/[0.04] text-steel-200",
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          kind === "error"
            ? "text-blood"
            : kind === "success"
              ? "text-emerald-400"
              : "text-steel-400",
        )}
      />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-steel-600">
      <span className="h-px flex-1 bg-white/[0.08]" />
      {children}
      <span className="h-px flex-1 bg-white/[0.08]" />
    </div>
  );
}
