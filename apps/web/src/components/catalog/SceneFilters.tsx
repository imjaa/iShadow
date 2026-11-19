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

/** Search + difficulty + tag chips. Press `/` anywhere to jump to search. */
export function SceneFilters({
  filter,
  onChange,
  tags,
  resultCount,
}: {
  filter: SceneFilter;
  onChange: (f: SceneFilter) => void;
  tags: string[];
  resultCount: number;
}) {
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

  const toggleTag = (t: string) =>
    onChange({ ...filter, tags: filter.tags.includes(t) ? filter.tags.filter((x) => x !== t) : [...filter.tags, t] });

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-steel-400" aria-hidden />
          <input
            ref={inputRef}
            type="search"
            value={filter.q}
            onChange={(e) => onChange({ ...filter, q: e.target.value })}
            onKeyDown={(e) => e.key === "Escape" && filter.q && (e.stopPropagation(), onChange({ ...filter, q: "" }))}
            placeholder="Search scenes, characters, shows…"
            aria-label="Search scenes"
            className={cn(
              "h-11 w-full rounded-md border border-glass bg-night/80 pl-10 pr-20 text-sm text-steel-50 placeholder:text-steel-400",
              "transition-colors duration-fast hover:border-glass-hover focus:border-ember-500/60 focus:outline-none focus-visible:ring-ember-500/25",
              "[&::-webkit-search-cancel-button]:hidden",
            )}
          />
          <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
            {filter.q ? (
              <button
                type="button"
                onClick={() => {
                  onChange({ ...filter, q: "" });
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="grid size-8 place-items-center rounded-sm text-steel-400 transition-colors hover:bg-white/[0.06] hover:text-steel-50"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : (
              <Kbd className="hidden md:inline-grid">/</Kbd>
            )}
          </div>
        </div>
        <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
          <Segmented
            aria-label="Difficulty"
            value={filter.difficulty}
            onChange={(difficulty) => onChange({ ...filter, difficulty })}
            options={LEVELS}
            className="h-11 items-center p-1 [&>button]:h-9"
          />
        </div>
      </div>

      {tags.length > 0 && (
        <div role="group" aria-label="Filter by tag" className="flex flex-wrap items-center gap-2">
          {tags.map((t) => {
            const on = filter.tags.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => toggleTag(t)}
                className={cn(
                  "h-8 rounded-full border px-3 text-xs font-medium transition-colors duration-fast",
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

      <p className="sr-only" role="status" aria-live="polite">
        {resultCount} {resultCount === 1 ? "scene" : "scenes"} shown
      </p>
    </div>
  );
}
