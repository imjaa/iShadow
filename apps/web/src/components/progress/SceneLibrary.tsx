import type { Difficulty, Scene } from "@ishadow/shared";
import type { FavoriteDto, SceneProgressDto } from "@ishadow/shared/api";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Clapperboard,
  Heart,
  LayoutGrid,
  MoreVertical,
  Play,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { type KeyboardEvent, type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { DifficultyBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { useLastScene } from "@/hooks/useLastScene";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

/* ───────────────────────────── model ───────────────────────────── */

/** Tabs are practice status; favorites are a separate toggle (a personal bookmark, not a status). */
type Tab = "all" | "completed" | "in-progress";
interface Filters {
  difficulties: Difficulty[];
  /** Only scenes practiced in the last 7 days. */
  recent: boolean;
}
const NO_FILTERS: Filters = { difficulties: [], recent: false };
const LEVELS: Difficulty[] = ["beginner", "intermediate", "advanced"];
const PAGE_SIZE = 10;
const RECENT_MS = 7 * 86_400_000;

/** One row: a scene with its practice record (absent for a favorite never practiced). */
interface Item {
  scene: Scene;
  progress?: SceneProgressDto;
  favorite: boolean;
}

const TABS: { value: Tab; label: string; Icon: typeof LayoutGrid }[] = [
  { value: "all", label: "All scenes", Icon: LayoutGrid },
  { value: "completed", label: "Completed", Icon: CheckCircle2 },
  { value: "in-progress", label: "In progress", Icon: CircleDashed },
];

const COLS = "md:grid-cols-[minmax(0,1fr)_72px_120px_120px_72px]";

/* ───────────────────────────── section ───────────────────────────── */

/**
 * "Scenes you've practiced" on the Progress page: status tabs (all / completed / in
 * progress), a favorites toggle, search across title, character and show, a filter
 * popover (difficulty, recently practiced) and a paged table. All of them combine.
 * The tab and the favorites toggle live in the URL (?tab=…&fav=1).
 */
export function SceneLibrary({
  progress,
  favorites,
  scenes,
}: {
  progress: SceneProgressDto[];
  favorites: FavoriteDto[];
  scenes: Map<string, Scene>;
}) {
  const { last } = useLastScene();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.value === params.get("tab"))?.value ?? "all") as Tab;
  const favOnly = params.get("fav") === "1";
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [page, setPage] = useState(0);

  // Favorites are kept locally so the heart in a row's menu updates instantly.
  const [favIds, setFavIds] = useState(() => new Set(favorites.map((f) => f.sceneId)));
  const [favOrder] = useState(() => new Map(favorites.map((f) => [f.sceneId, f.createdAt])));
  const toggleFavorite = async (sceneId: string) => {
    const was = favIds.has(sceneId);
    const flip = (on: boolean) =>
      setFavIds((s) => {
        const n = new Set(s);
        if (on) n.add(sceneId);
        else n.delete(sceneId);
        return n;
      });
    flip(!was);
    if (!was && !favOrder.has(sceneId)) favOrder.set(sceneId, new Date().toISOString());
    try {
      await (was ? api.removeFavorite(sceneId) : api.addFavorite(sceneId));
    } catch {
      flip(was);
    }
  };

  const practiced = useMemo<Item[]>(
    () =>
      progress
        .filter((p) => scenes.has(p.sceneId))
        .sort((a, b) => (b.lastPracticedAt ?? "").localeCompare(a.lastPracticedAt ?? ""))
        .map((p) => ({ scene: scenes.get(p.sceneId)!, progress: p, favorite: favIds.has(p.sceneId) })),
    [progress, scenes, favIds],
  );
  const favItems = useMemo<Item[]>(() => {
    const byScene = new Map(progress.map((p) => [p.sceneId, p]));
    return [...favIds]
      .filter((id) => scenes.has(id))
      .sort((a, b) => (favOrder.get(b) ?? "").localeCompare(favOrder.get(a) ?? ""))
      .map((id) => ({ scene: scenes.get(id)!, progress: byScene.get(id), favorite: true }));
  }, [favIds, favOrder, progress, scenes]);

  // Favorites on: the favorited scenes (practiced or not). Off: everything practiced.
  const source = favOnly ? favItems : practiced;
  const base: Record<Tab, Item[]> = {
    all: source,
    completed: source.filter((i) => i.progress && i.progress.timesCompleted > 0),
    "in-progress": source.filter((i) => i.progress && i.progress.timesCompleted === 0),
  };

  const q = query.trim().toLowerCase();
  const visible = base[tab].filter((i) => {
    const { scene, progress: p } = i;
    if (q && ![scene.title, scene.character, scene.show].some((s) => s.toLowerCase().includes(q))) return false;
    if (filters.difficulties.length && !filters.difficulties.includes(scene.difficulty)) return false;
    if (filters.recent && !(p?.lastPracticedAt && Date.now() - new Date(p.lastPracticedAt).getTime() < RECENT_MS)) return false;
    return true;
  });

  // Back to page 1 whenever what's shown changes.
  const filterKey = `${tab}|${favOnly}|${q}|${JSON.stringify(filters)}`;
  useEffect(() => setPage(0), [filterKey]);
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const current = Math.min(page, pages - 1);
  const shown = visible.slice(current * PAGE_SIZE, current * PAGE_SIZE + PAGE_SIZE);

  const setParam = (key: string, value: string | null) =>
    setParams(
      (prev) => {
        const n = new URLSearchParams(prev);
        if (value === null) n.delete(key);
        else n.set(key, value);
        return n;
      },
      { replace: true },
    );
  const setTab = (t: Tab) => setParam("tab", t === "all" ? null : t);
  const setFavOnly = (on: boolean) => setParam("fav", on ? "1" : null);

  const activeFilters = filters.difficulties.length + (filters.recent ? 1 : 0);
  const narrowed = q !== "" || activeFilters > 0;
  const clearAll = () => {
    setQuery("");
    setFilters(NO_FILTERS);
  };

  return (
    <section aria-labelledby="practiced-heading" className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id="practiced-heading" className="flex items-center gap-2.5 text-lg font-semibold text-steel-50">
          <Clapperboard className="size-5 text-ember-500" aria-hidden />
          {favOnly ? "Your favorite scenes" : "Scenes you\u2019ve practiced"}
        </h2>
        <span className="text-sm text-steel-400">{source.length} total</span>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <TabBar tab={tab} onChange={setTab} counts={{ all: base.all.length, completed: base.completed.length, "in-progress": base["in-progress"].length }} />
        <div className="flex items-center gap-2 lg:w-[400px]">
          <SearchBox value={query} onChange={setQuery} />
          <FavoritesToggle on={favOnly} count={favItems.length} onChange={setFavOnly} />
          <FilterButton filters={filters} onChange={setFilters} active={activeFilters} />
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.06] bg-night/70">
        {base[tab].length === 0 ? (
          <EmptyBase tab={tab} favOnly={favOnly} onShowAll={() => (favOnly && base.all.length === 0 ? setFavOnly(false) : setTab("all"))} />
        ) : visible.length === 0 ? (
          <EmptyFiltered onClear={narrowed ? clearAll : undefined} />
        ) : (
          <>
            <div
              aria-hidden
              className={cn(
                "hidden gap-4 rounded-t-2xl border-b border-white/[0.06] px-6 py-3 text-[11px] font-semibold uppercase tracking-wider text-steel-500 md:grid",
                COLS,
              )}
            >
              <span>Scene</span>
              <span className="text-center">Lines</span>
              <span className="text-center">Completed</span>
              <span className="text-center">Last practiced</span>
              <span />
            </div>
            <ul className="divide-y divide-white/[0.05]">
              {shown.map((item, i) => (
                <SceneRow
                  key={item.scene.id}
                  item={item}
                  selected={last?.slug === item.scene.slug}
                  isLast={i === shown.length - 1}
                  menuUp={shown.length > 2 && i >= shown.length - 2}
                  onToggleFavorite={() => void toggleFavorite(item.scene.id)}
                />
              ))}
            </ul>
            <Pager page={current} pages={pages} total={visible.length} onPage={setPage} />
          </>
        )}
      </div>
    </section>
  );
}

/* ───────────────────────────── controls ───────────────────────────── */

function TabBar({ tab, onChange, counts }: { tab: Tab; onChange: (t: Tab) => void; counts: Record<Tab, number> }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const i = TABS.findIndex((t) => t.value === tab);
    const n = (i + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length;
    onChange(TABS[n]!.value);
    refs.current[n]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Filter scenes"
      onKeyDown={onKeyDown}
      className="scrollbar-thin -mx-1 flex gap-1 overflow-x-auto rounded-xl border border-white/[0.05] bg-night/60 p-1 lg:mx-0"
    >
      {TABS.map(({ value, label, Icon }, i) => {
        const active = value === tab;
        return (
          <button
            key={value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(value)}
            className={cn(
              "relative flex h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors duration-fast focus-visible:ring-offset-0",
              active ? "text-steel-50" : "text-steel-400 hover:bg-white/[0.03] hover:text-steel-200",
            )}
          >
            {active && (
              <motion.span
                layoutId="scene-tab"
                className="absolute inset-0 rounded-lg bg-white/[0.06]"
                transition={{ type: "spring", bounce: 0.15, duration: 0.4 }}
              >
                <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-ember-500" />
              </motion.span>
            )}
            <Icon className={cn("relative size-4", active && "text-ember-500")} aria-hidden />
            <span className="relative">{label}</span>
            <span
              className={cn(
                "relative min-w-5 rounded-full px-1.5 text-center text-xs tabular-nums leading-5",
                active ? "bg-ember-500/15 text-ember-400" : "bg-white/[0.06] text-steel-400",
              )}
            >
              {counts[value]}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-steel-400" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && value && (e.stopPropagation(), onChange(""))}
        placeholder="Search your scenes…"
        aria-label="Search your scenes by title, character or show"
        className="h-11 w-full rounded-xl border border-white/[0.06] bg-night/60 pl-10 pr-9 text-sm text-steel-50 transition-colors duration-fast placeholder:text-steel-500 hover:border-white/[0.1] focus:border-ember-500/50 focus:outline-none focus-visible:ring-ember-500/25 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-steel-400 hover:bg-white/[0.06] hover:text-steel-50"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}

/** Closes a popover on outside pointer-down or Escape. */
function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && close();
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [ref, open, close]);
}

const POPOVER =
  "absolute z-dropdown rounded-xl border border-white/[0.08] bg-iron/95 p-1.5 shadow-raised backdrop-blur-xl";

/** Heart toggle beside the search: shows only favorited scenes. A bookmark filter, not a tab. */
function FavoritesToggle({ on, count, onChange }: { on: boolean; count: number; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      aria-label={`Favorites only (${count})`}
      title={on ? "Showing favorites only" : "Show favorites only"}
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-xl border bg-night/60 transition-colors duration-fast",
        on ? "border-ember-500/40 bg-ember-500/10 text-ember-500" : "border-white/[0.06] text-steel-300 hover:border-white/[0.1] hover:text-steel-50",
      )}
    >
      <Heart className={cn("size-4", on && "fill-current")} aria-hidden />
      {count > 0 && (
        <span
          className={cn(
            "absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold tabular-nums",
            on ? "bg-ember-500 text-void" : "bg-slate text-steel-200 ring-1 ring-white/[0.08]",
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function FilterButton({ filters, onChange, active }: { filters: Filters; onChange: (f: Filters) => void; active: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));

  const option = (checked: boolean, label: ReactNode, onClick: () => void) => (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={checked}
      onClick={onClick}
      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-steel-200 transition-colors hover:bg-white/[0.06] hover:text-steel-50"
    >
      <span
        className={cn(
          "grid size-4 shrink-0 place-items-center rounded border transition-colors",
          checked ? "border-ember-500 bg-ember-500" : "border-steel-600",
        )}
      >
        {checked && <span className="size-1.5 rounded-[1px] bg-void" />}
      </span>
      {label}
    </button>
  );
  const group = (title: string) => <p className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-steel-500">{title}</p>;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={active ? `Filters (${active} active)` : "Filters"}
        className={cn(
          "relative grid size-11 shrink-0 place-items-center rounded-xl border bg-night/60 transition-colors duration-fast",
          open || active ? "border-ember-500/40 text-ember-400" : "border-white/[0.06] text-steel-300 hover:border-white/[0.1] hover:text-steel-50",
        )}
      >
        <SlidersHorizontal className="size-4" aria-hidden />
        {active > 0 && (
          <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-ember-500 text-[11px] font-bold text-void">{active}</span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.16, ease: [0.16, 1, 0.3, 1] } }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.1 } }}
            className={cn(POPOVER, "right-0 top-full mt-2 w-60 origin-top-right")}
          >
            {group("Difficulty")}
            {LEVELS.map((d) =>
              option(
                filters.difficulties.includes(d),
                <span className="capitalize">{d}</span>,
                () =>
                  onChange({
                    ...filters,
                    difficulties: filters.difficulties.includes(d) ? filters.difficulties.filter((x) => x !== d) : [...filters.difficulties, d],
                  }),
              ),
            )}
            {group("Activity")}
            {option(filters.recent, "Recently practiced (7 days)", () => onChange({ ...filters, recent: !filters.recent }))}
            <div className="mt-1.5 border-t border-white/[0.06] pt-1.5">
              <button
                type="button"
                disabled={!active}
                onClick={() => onChange(NO_FILTERS)}
                className="w-full rounded-lg px-2.5 py-2 text-left text-sm text-steel-400 transition-colors hover:bg-white/[0.06] hover:text-steel-50 disabled:pointer-events-none disabled:opacity-40"
              >
                Reset filters
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────────── rows ───────────────────────────── */

function SceneRow({
  item,
  selected,
  isLast,
  menuUp,
  onToggleFavorite,
}: {
  item: Item;
  selected: boolean;
  isLast: boolean;
  menuUp: boolean;
  onToggleFavorite: () => void;
}) {
  const { scene, progress: p, favorite } = item;
  const href = `/scene/${scene.slug}`;
  return (
    <li
      className={cn(
        "group relative transition-colors duration-fast hover:bg-white/[0.025]",
        selected && "bg-ember-500/[0.035]",
        isLast && "rounded-b-2xl",
      )}
    >
      {/* Orange accent: always on the scene you're working on, on hover for the rest. */}
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-0 left-0 w-0.5 bg-ember-500 transition-opacity duration-fast",
          selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          isLast && "rounded-bl-2xl",
        )}
      />
      <div className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3.5 sm:px-6", COLS)}>
        <Link to={href} className="flex min-w-0 items-center gap-4 rounded-lg focus-visible:ring-offset-0">
          <img
            src={scene.posterUrl}
            alt=""
            loading="lazy"
            className="aspect-video w-28 shrink-0 rounded-lg object-cover ring-1 ring-white/[0.08] sm:w-36"
          />
          <div className="min-w-0">
            <p className="truncate font-medium text-steel-50">
              {scene.title}
              {selected && <span className="sr-only"> (current scene)</span>}
            </p>
            <p className="mt-0.5 truncate text-sm text-steel-400">
              {scene.character} · {scene.show}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <DifficultyBadge difficulty={scene.difficulty} />
              {/* Compact stats on small screens; the columns take over from md. */}
              <span className="flex items-center gap-2 text-xs text-steel-400 md:hidden">
                <StatusCell p={p} compact />
                {p && <span>· {relativeDay(p.lastPracticedAt)}</span>}
              </span>
            </div>
          </div>
        </Link>

        <span className="hidden text-center text-sm tabular-nums text-steel-200 md:block">{p ? p.completedLines.length : "—"}</span>
        <span className="hidden justify-center md:flex">
          <StatusCell p={p} />
        </span>
        <span className="hidden text-center text-sm text-steel-300 md:block">{p ? relativeDay(p.lastPracticedAt) : "—"}</span>

        <div className="flex items-center justify-end gap-0.5">
          <Link
            to={href}
            aria-label={`Open ${scene.title}`}
            tabIndex={-1}
            className="hidden size-8 place-items-center rounded-lg text-steel-500 transition-colors group-hover:text-steel-200 sm:grid"
          >
            <ChevronRight className="size-5 transition-transform duration-fast group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <RowMenu title={scene.title} href={href} favorite={favorite} up={menuUp} onToggleFavorite={onToggleFavorite} />
        </div>
      </div>
    </li>
  );
}

function StatusCell({ p, compact = false }: { p?: SceneProgressDto; compact?: boolean }) {
  if (p && p.timesCompleted > 0) {
    return (
      <span className={cn("inline-flex items-center gap-1.5 font-medium text-moss", compact ? "text-xs" : "text-sm")}>
        <CheckCircle2 className={compact ? "size-3.5" : "size-4"} aria-hidden />
        {p.timesCompleted}×<span className="sr-only"> completed</span>
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-white/[0.07] bg-white/[0.04] font-medium",
        compact ? "px-2 text-[11px] leading-5" : "px-2.5 py-0.5 text-xs",
        p ? "text-steel-300" : "text-steel-500",
      )}
    >
      {p ? "In progress" : "Not started"}
    </span>
  );
}

function RowMenu({
  title,
  href,
  favorite,
  up,
  onToggleFavorite,
}: {
  title: string;
  href: string;
  favorite: boolean;
  up: boolean;
  onToggleFavorite: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open, () => setOpen(false));
  const item = "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-steel-200 transition-colors hover:bg-white/[0.06] hover:text-steel-50";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`More actions for ${title}`}
        className={cn(
          "grid size-8 place-items-center rounded-lg text-steel-500 transition-colors hover:bg-white/[0.06] hover:text-steel-50",
          open && "bg-white/[0.06] text-steel-50",
        )}
      >
        <MoreVertical className="size-4" aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1, transition: { duration: 0.14 } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            className={cn(POPOVER, "right-0 w-52", up ? "bottom-full mb-1.5 origin-bottom-right" : "top-full mt-1.5 origin-top-right")}
          >
            <Link to={href} role="menuitem" className={item}>
              <Play className="size-4" aria-hidden /> Practice scene
            </Link>
            <button
              type="button"
              role="menuitem"
              className={item}
              onClick={() => {
                onToggleFavorite();
                setOpen(false);
              }}
            >
              <Heart className={cn("size-4", favorite && "fill-ember-500 text-ember-500")} aria-hidden />
              {favorite ? "Remove from favorites" : "Add to favorites"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────────────────────── footer + empty states ───────────────────────────── */

function Pager({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (p: number) => void }) {
  const from = page * PAGE_SIZE + 1;
  const to = Math.min(total, from + PAGE_SIZE - 1);
  const btn = "grid size-8 place-items-center rounded-lg border text-sm tabular-nums transition-colors disabled:pointer-events-none disabled:opacity-35";
  return (
    <div className="flex items-center justify-between gap-4 rounded-b-2xl border-t border-white/[0.06] px-4 py-3 sm:px-6">
      <p className="text-sm text-steel-400" aria-live="polite">
        Showing {from}–{to} of {total} {total === 1 ? "scene" : "scenes"}
      </p>
      {pages > 1 && (
        <nav className="flex items-center gap-1.5" aria-label="Pages">
          <button type="button" className={cn(btn, "border-white/[0.06] text-steel-300 hover:bg-white/[0.05]")} disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page">
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onPage(i)}
              aria-current={i === page ? "page" : undefined}
              className={cn(btn, i === page ? "border-ember-500/60 font-semibold text-ember-400" : "border-white/[0.06] text-steel-300 hover:bg-white/[0.05]")}
            >
              {i + 1}
            </button>
          ))}
          <button type="button" className={cn(btn, "border-white/[0.06] text-steel-300 hover:bg-white/[0.05]")} disabled={page >= pages - 1} onClick={() => onPage(page + 1)} aria-label="Next page">
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}

function EmptyShell({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl border border-white/[0.06] bg-white/[0.03] text-steel-300 [&_svg]:size-6">{icon}</span>
      <p className="mt-4 text-base font-semibold text-steel-50">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-steel-400">{body}</p>
      <div className="mt-5">{action}</div>
    </div>
  );
}

function EmptyBase({ tab, favOnly, onShowAll }: { tab: Tab; favOnly: boolean; onShowAll: () => void }) {
  const browse = (
    <Link to="/scenes" className={buttonVariants({ variant: "secondary" })}>
      Browse scenes
    </Link>
  );
  const showAll = (label: string) => (
    <button type="button" onClick={onShowAll} className={buttonVariants({ variant: "secondary" })}>
      {label}
    </button>
  );
  if (favOnly && tab === "all") {
    return <EmptyShell icon={<Heart />} title="No favorites yet" body="Tap the heart on any scene, or use a row's menu, to keep it here for later." action={showAll("Show all scenes")} />;
  }
  if (tab === "all") {
    return <EmptyShell icon={<Clapperboard />} title="Nothing practiced yet" body="Pick a scene and shadow your first line. It will show up here." action={browse} />;
  }
  const what = favOnly ? "favorites" : "scenes";
  return tab === "completed" ? (
    <EmptyShell icon={<CheckCircle2 />} title={`No completed ${what} yet`} body="Practice every line of a scene to complete it." action={showAll("Show all")} />
  ) : (
    <EmptyShell icon={<CircleDashed />} title={`No ${what} in progress`} body="Scenes you've started but not finished will show up here." action={showAll("Show all")} />
  );
}

function EmptyFiltered({ onClear }: { onClear?: () => void }) {
  return (
    <EmptyShell
      icon={<SearchX />}
      title="No scenes match"
      body="Try a different search, or loosen the filters."
      action={
        onClear && (
          <button type="button" onClick={onClear} className={buttonVariants({ variant: "secondary" })}>
            Clear search and filters
          </button>
        )
      }
    />
  );
}

/* ───────────────────────────── helpers ───────────────────────────── */

function relativeDay(iso: string | null) {
  if (!iso) return "Never";
  const then = new Date(iso);
  const start = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(then)) / 86_400_000);
  if (diff <= 0) return "Today";
  if (diff === 1) return "Yesterday";
  if (diff < 7) return `${diff} days ago`;
  return then.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
