import { AnimatePresence, motion } from "framer-motion";
import { Check, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Difficulty } from "@ishadow/shared";
import { Segmented } from "@/components/ui/segmented";
import { Kbd } from "@/components/shell/ShortcutsPopover";
import type { SceneFilter } from "@/lib/scene-filter";
import { cn } from "@/lib/utils";

const LEVELS: { value: Difficulty | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

/** Search box for the page header. Press `/` anywhere to focus it; Esc clears it. */
export function SceneSearch({ value, onChange, className }: { value: string; onChange: (q: string) => void; className?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || el?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-steel-400" aria-hidden />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && value && (e.stopPropagation(), onChange(""))}
        placeholder="Search scenes, characters, shows…"
        aria-label="Search scenes"
        className={cn(
          "h-11 w-full rounded-full border border-white/[0.08] bg-night/75 pl-11 pr-12 text-sm text-steel-50 backdrop-blur-md",
          "shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] placeholder:text-steel-400",
          "transition-[border-color,box-shadow,background-color] duration-fast hover:border-white/[0.15] hover:bg-night/90",
          "focus:border-ember-500/60 focus:bg-night focus:outline-none focus:shadow-[0_0_0_3px_theme(colors.ember.500/15%)]",
          "[&::-webkit-search-cancel-button]:hidden",
        )}
      />
      <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center">
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="grid size-7 place-items-center rounded-full text-steel-400 transition-colors hover:bg-white/[0.08] hover:text-steel-50"
          >
            <X className="size-3.5" aria-hidden />
          </button>
        ) : (
          <Kbd className="hidden md:inline-grid">/</Kbd>
        )}
      </div>
    </div>
  );
}

/**
 * Studio filter dock: difficulty switcher + live count/reset on top, wrapped tag
 * chips cleanly separated below so labels are never clipped mid-word.
 */
export function SceneFacets({
  filter,
  onChange,
  tags,
  resultCount,
  total,
  hasActiveFilters = false,
  onReset,
}: {
  filter: SceneFilter;
  onChange: (f: SceneFilter) => void;
  tags: string[];
  resultCount: number;
  total: number;
  hasActiveFilters?: boolean;
  onReset?: () => void;
}) {
  const [showAllTags, setShowAllTags] = useState(false);
  const canToggleTags = tags.some((t, i) => i >= 5 && !filter.tags.includes(t));
  const visibleTags = showAllTags || !canToggleTags ? tags : tags.filter((t, i) => i < 5 || filter.tags.includes(t));

  const toggleTag = (t: string) =>
    onChange({ ...filter, tags: filter.tags.includes(t) ? filter.tags.filter((x) => x !== t) : [...filter.tags, t] });

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-night/90 to-night/60 p-3.5 shadow-[0_14px_36px_-18px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.05)] backdrop-blur-xl sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          pill
          aria-label="Difficulty"
          value={filter.difficulty}
          onChange={(difficulty) => onChange({ ...filter, difficulty })}
          options={LEVELS}
          className="max-w-full overflow-x-auto"
        />

        <div className="flex items-center gap-2.5">
          <AnimatePresence initial={false}>
            {hasActiveFilters && onReset && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.16 }}
                onClick={onReset}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-ember-500/30 bg-ember-500/10 px-3 text-xs font-medium text-ember-300 transition-colors duration-fast hover:border-ember-500/50 hover:bg-ember-500/20 hover:text-ember-200 active:scale-[0.97]"
              >
                <RotateCcw className="size-3" aria-hidden />
                Clear filters
              </motion.button>
            )}
          </AnimatePresence>

          <p
            className="inline-flex h-8 items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-3 font-mono text-[11px] font-medium uppercase tracking-wider text-steel-300 tabular-nums"
            role="status"
            aria-live="polite"
          >
            <span
              className={cn("size-1.5 rounded-full", resultCount > 0 ? "bg-ember-500 shadow-[0_0_8px_theme(colors.ember.500/80%)]" : "bg-steel-500")}
              aria-hidden
            />
            {resultCount === total ? `${total} ${total === 1 ? "scene" : "scenes"}` : `${resultCount} of ${total}`}
          </p>
        </div>
      </div>

      {tags.length > 0 && (
        <div
          role="group"
          aria-label="Filter by tag"
          className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3.5"
        >
          <span className="mr-1 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-steel-500">
            <SlidersHorizontal className="size-3" aria-hidden />
            Tags
          </span>

          {visibleTags.map((t) => {
            const on = filter.tags.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => toggleTag(t)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-fast active:scale-[0.97]",
                  on
                    ? "border-ember-500/50 bg-ember-500/15 text-ember-200 shadow-[0_0_18px_-6px_theme(colors.ember.500/70%)]"
                    : "border-white/[0.07] bg-white/[0.025] text-steel-300 hover:border-white/[0.16] hover:bg-white/[0.06] hover:text-steel-50",
                )}
              >
                {on ? (
                  <Check className="size-3 text-ember-400" strokeWidth={2.5} aria-hidden />
                ) : (
                  <span className="text-steel-500" aria-hidden>
                    #
                  </span>
                )}
                <span>{t}</span>
              </button>
            );
          })}

          {canToggleTags && (
            <button
              type="button"
              aria-expanded={showAllTags}
              onClick={() => setShowAllTags((v) => !v)}
              className="ml-1 inline-flex h-8 items-center px-1 text-xs font-medium text-ember-400 underline underline-offset-4 transition-colors duration-fast hover:text-ember-300"
            >
              {showAllTags ? "less" : "more"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
