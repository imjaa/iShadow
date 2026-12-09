import { AnimatePresence, motion } from "framer-motion";
import { Clapperboard, SearchX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { useScenes } from "@/hooks/useScene";
import { ErrorState } from "@/components/ErrorState";
import { PageMeta } from "@/components/PageMeta";
import { SceneCard, SceneCardSkeleton } from "@/components/SceneCard";
import { SceneFacets, SceneSearch } from "@/components/catalog/SceneFilters";
import { FeaturedScene, FeaturedSceneSkeleton } from "@/components/catalog/FeaturedScene";
import { SuggestSceneCard } from "@/components/catalog/SuggestSceneCard";
import { useAuth } from "@/hooks/useAuth";
import { useLastScene } from "@/hooks/useLastScene";
import { Button } from "@/components/ui/button";
import { EMPTY_FILTER, type SceneFilter, filterFromParams, filterScenes, filterToParams, isFiltered, popularTags } from "@/lib/scene-filter";

const GRID = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

export function ScenesPage() {
  const scenes = useScenes();
  const { user, isSignedIn } = useAuth();
  const { last } = useLastScene();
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

  // Banner: the scene this browser was last practicing, else the first scene.
  const lastScene = all?.find((sc) => sc.slug === last?.slug);
  const featured = lastScene ?? all?.[0];
  const showFeatured = !isFiltered(filter);
  const firstName = (user?.displayName || user?.name || "").split(/\s+/)[0];

  return (
    <div className="min-h-dvh">
      <PageMeta title="Scenes · iShadow" description="Pick a movie scene to shadow." />
      <main className="mx-auto max-w-6xl space-y-8 px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
        {/* Header: title + tagline on the left, search on the right */}
        <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="min-w-0"
          >
            <p className="eyebrow">{isSignedIn && firstName ? `${greeting()}, ${firstName}` : "Scene library"}</p>
            <h1 className="mt-1 font-display text-4xl leading-none tracking-display text-steel-50 sm:text-5xl">
              Speak like the <span className="text-ember-500">screen</span>.
            </h1>
            <p className="mt-2 max-w-lg text-steel-300">Pick a scene. Shadow every word in sync. Record your duet and share it.</p>
          </motion.div>
          <SceneSearch value={filter.q} onChange={(q) => setFilter({ ...filter, q })} className="w-full md:w-80 lg:w-96" />
        </header>

        {/* Featured / continue banner (hidden while filtering, to focus on results) */}
        {scenes.status === "loading" && <FeaturedSceneSkeleton />}
        {featured && showFeatured && <FeaturedScene scene={featured} resume={!!lastScene} />}

        {/* "Got a scene in mind?" (closable; the sidebar then offers "Suggest a scene") */}
        <SuggestSceneCard />

        {/* Filters + results */}
        <section aria-labelledby="all-scenes" className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 id="all-scenes" className="font-display text-2xl tracking-display text-steel-50 sm:text-3xl">
              All scenes
            </h2>
          </div>

          {all && all.length > 0 && (
            <SceneFacets
              filter={filter}
              onChange={setFilter}
              tags={tags}
              resultCount={shown.length}
              total={all.length}
              hasActiveFilters={isFiltered(filter)}
              onReset={() => setFilter(EMPTY_FILTER)}
            />
          )}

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
                {shown.map((sc, i) => (
                  <SceneCard key={sc.id} scene={sc} index={i} />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>
      </main>
    </div>
  );
}

/** "Good morning" / "Good afternoon" / "Good evening" by local time. */
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto flex max-w-md flex-col items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-gradient-to-b from-night/85 to-void/90 px-6 py-14 text-center shadow-glass"
    >
      <span className="grid size-12 place-items-center rounded-full bg-ember-500/10 text-ember-400 ring-1 ring-ember-500/20" aria-hidden>
        {icon}
      </span>
      <p className="font-display text-2xl tracking-display text-steel-50">{title}</p>
      <p className="text-sm text-steel-400">{body}</p>
      {action}
    </motion.div>
  );
}
