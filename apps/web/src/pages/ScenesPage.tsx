import { AnimatePresence, motion } from "framer-motion";
import { Clapperboard, SearchX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useScenes } from "@/hooks/useScene";
import { ErrorState } from "@/components/ErrorState";
import { AppHeader } from "@/components/shell/AppHeader";
import { PageMeta } from "@/components/PageMeta";
import { SceneCard, SceneCardSkeleton } from "@/components/SceneCard";
import { SceneFilters } from "@/components/catalog/SceneFilters";
import { Button } from "@/components/ui/button";
import { EMPTY_FILTER, type SceneFilter, filterFromParams, filterScenes, filterToParams, isFiltered, popularTags } from "@/lib/scene-filter";

const GRID = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

export function ScenesPage() {
  const scenes = useScenes();
  const [params, setParams] = useSearchParams();
  const query = params.toString();
  const fromUrl = useMemo(() => filterFromParams(new URLSearchParams(query)), [query]);
  // The search box is driven by local state: URL updates land a tick later, and a
  // URL-controlled input would drop fast keystrokes. The URL follows (debounced).
  const [q, setQ] = useState(fromUrl.q);
  const filter = useMemo(() => ({ ...fromUrl, q }), [fromUrl, q]);
  const writeUrl = useCallback(
    (f: SceneFilter) => setParams(filterToParams(f), { replace: true, preventScrollReset: true }),
    [setParams],
  );
  const urlRef = useRef(fromUrl);
  urlRef.current = fromUrl;

  const setFilter = (f: SceneFilter) => {
    setQ(f.q);
    // Difficulty / tag changes and clearing the search apply to the URL right away.
    const facetsChanged = f.difficulty !== fromUrl.difficulty || f.tags.join("|") !== fromUrl.tags.join("|");
    if (facetsChanged || f.q === "") writeUrl(f);
  };

  // Typed text reaches the URL once typing pauses.
  useEffect(() => {
    if (q === urlRef.current.q) return;
    const t = setTimeout(() => writeUrl({ ...urlRef.current, q }), 250);
    return () => clearTimeout(t);
  }, [q, writeUrl]);

  const all = scenes.status === "success" ? scenes.data : null;
  const tags = useMemo(() => (all ? popularTags(all) : []), [all]);
  const shown = useMemo(() => (all ? filterScenes(all, filter) : []), [all, filter]);

  return (
    <div className="min-h-dvh">
      <PageMeta title="Scenes · iShadow" description="Pick a movie scene to shadow." />
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="relative pb-8 pt-10 sm:pb-10 sm:pt-14">
          <div aria-hidden className="pointer-events-none absolute -left-20 -top-10 size-72 rounded-full bg-ember-500/10 blur-[100px]" />
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="relative font-display text-5xl leading-[0.95] tracking-display text-steel-50 sm:text-6xl"
          >
            Speak like
            <br />
            the <span className="text-ember-500">screen</span>.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-4 max-w-md text-steel-300"
          >
            Pick a scene. Shadow every word in sync. Record your duet and share it.
          </motion.p>
        </section>

        <div className="mb-6">
          <SceneFilters filter={filter} onChange={setFilter} tags={tags} resultCount={shown.length} />
        </div>

        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-steel-400">
            {all ? (isFiltered(filter) ? `${shown.length} of ${all.length} scenes` : `${all.length} scenes`) : "Scenes"}
          </h2>
          {all && isFiltered(filter) && (
            <button type="button" onClick={() => setFilter(EMPTY_FILTER)} className="text-xs font-medium text-ember-400 hover:text-ember-300">
              Clear filters
            </button>
          )}
        </div>

        {scenes.status === "loading" && (
          <div className={GRID} aria-busy="true" aria-label="Loading scenes">
            {[0, 1, 2].map((i) => (
              <SceneCardSkeleton key={i} />
            ))}
          </div>
        )}

        {scenes.status === "error" && <ErrorState error={scenes.error} onRetry={scenes.reload} />}

        {all && all.length === 0 && (
          <EmptyState icon={<Clapperboard className="size-6" />} title="No scenes yet" body="New scenes are on the way. Check back soon." />
        )}

        {all && all.length > 0 && shown.length === 0 && (
          <EmptyState
            icon={<SearchX className="size-6" />}
            title="No scenes match"
            body="Try another word, or loosen the difficulty and tag filters."
            action={
              <Button variant="secondary" size="sm" onClick={() => setFilter(EMPTY_FILTER)}>
                Clear filters
              </Button>
            }
          />
        )}

        {shown.length > 0 && (
          <motion.div layout className={GRID}>
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map((s, i) => (
                <SceneCard key={s.id} scene={s} index={i} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>
    </div>
  );
}

function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto flex max-w-sm flex-col items-center gap-3 rounded-xl border border-dashed border-white/10 px-6 py-14 text-center"
    >
      <span className="grid size-12 place-items-center rounded-full bg-white/[0.04] text-steel-300" aria-hidden>
        {icon}
      </span>
      <p className="font-display text-2xl tracking-display text-steel-50">{title}</p>
      <p className="text-sm text-steel-400">{body}</p>
      {action}
    </motion.div>
  );
}
