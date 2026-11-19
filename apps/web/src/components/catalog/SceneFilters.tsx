import { Search, X } from "lucide-react";
import { useEffect, useRef } from "react";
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
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-steel-400" aria-hidden />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && value && (e.stopPropagation(), onChange(""))}
        placeholder="Search scenes, characters, shows…"
        aria-label="Search scenes"
        className={cn(
          "h-11 w-full rounded-full border border-glass bg-night/80 pl-10 pr-12 text-sm text-steel-50 placeholder:text-steel-400",
          "transition-colors duration-fast hover:border-glass-hover focus:border-ember-500/60 focus:outline-none focus-visible:ring-ember-500/25",
          "[&::-webkit-search-cancel-button]:hidden",
        )}
      />
      <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center">
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="grid size-8 place-items-center rounded-full text-steel-400 transition-colors hover:bg-white/[0.06] hover:text-steel-50"
          >
            <X className="size-4" aria-hidden />
          </button>
        ) : (
          <Kbd className="hidden md:inline-grid">/</Kbd>
        )}
      </div>
    </div>
  );
}

/**
 * One filter bar: difficulty on the left, tag chips in a horizontally scrolling
 * row, and the result count on the right. Announces the count to screen readers.
 */
export function SceneFacets({
  filter,
  onChange,
  tags,
  resultCount,
  total,
}: {
  filter: SceneFilter;
  onChange: (f: SceneFilter) => void;
  tags: string[];
  resultCount: number;
  total: number;
}) {
  const toggleTag = (t: string) =>
    onChange({ ...filter, tags: filter.tags.includes(t) ? filter.tags.filter((x) => x !== t) : [...filter.tags, t] });

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
      <Segmented
        aria-label="Difficulty"
        value={filter.difficulty}
        onChange={(difficulty) => onChange({ ...filter, difficulty })}
        options={LEVELS}
        className="h-10 shrink-0 items-center self-start rounded-full p-1 [&>button]:h-8 [&>button]:rounded-full [&>button>span:first-child]:rounded-full"
      />

      {tags.length > 0 && (
        <div
          role="group"
          aria-label="Filter by tag"
          className="scrollbar-thin -mx-4 flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-4 pb-1 [mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-24px),transparent)] lg:mx-0 lg:px-0 lg:pb-0 lg:[mask-image:linear-gradient(to_right,black_calc(100%-32px),transparent)]"
        >
          {tags.map((t) => {
            const on = filter.tags.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => toggleTag(t)}
                className={cn(
                  "h-8 shrink-0 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-colors duration-fast",
                  on
                    ? "border-ember-500/50 bg-ember-500/15 text-ember-300"
                    : "border-glass bg-white/[0.03] text-steel-300 hover:border-glass-hover hover:text-steel-50",
                )}
              >
                #{t}
              </button>
            );
          })}
        </div>
      )}

      <p className="shrink-0 text-xs font-semibold uppercase tracking-wide text-steel-400" role="status" aria-live="polite">
        {resultCount === total ? `${total} ${total === 1 ? "scene" : "scenes"}` : `${resultCount} of ${total}`}
      </p>
    </div>
  );
}
