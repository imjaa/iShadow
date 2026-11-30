import type { Scene } from "@ishadow/shared";
import type { FavoriteDto, SceneProgressDto, StatsDto } from "@ishadow/shared/api";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { Link } from "react-router";
import { ErrorState } from "@/components/ErrorState";
import { PageMeta } from "@/components/PageMeta";
import { SceneLibrary } from "@/components/progress/SceneLibrary";
import { EnergyWaveform } from "@/components/progress/EnergyWaveform";
import { ShadowCore } from "@/components/progress/ShadowCore";
import { StreakTracker } from "@/components/progress/StreakTracker";
import { buttonVariants } from "@/components/ui/button";
import { useAsync } from "@/hooks/useAsync";
import { useLastScene } from "@/hooks/useLastScene";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

export function MyProgressPage() {
  const data = useAsync(async (signal) => {
    const [stats, progress, scenes, favorites] = await Promise.all([
      api.stats(signal),
      api.listProgress(signal),
      api.listScenes(signal),
      api.favorites(signal),
    ]);
    return { stats, progress, favorites, scenes: new Map<string, Scene>(scenes.map((s) => [s.id, s])) };
  }, []);
  const { last } = useLastScene();

  return (
    <div className="min-h-dvh">
      <PageMeta title="My progress · iShadow" />
      <main className="mx-auto max-w-6xl space-y-6 px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
        <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.42, ease: EASE }} className="min-w-0">
            <p className="eyebrow">Your practice</p>
            <h1 className="mt-1 font-display text-4xl leading-none tracking-display text-steel-50 sm:text-5xl">
              My <span className="text-ember-500">progress</span>
            </h1>
            <p className="mt-2 max-w-lg text-steel-300">
              {data.status === "success" ? summary(data.data.stats, data.data.progress.length) : "Streaks, practice time and every scene you've shadowed."}
            </p>
          </motion.div>
          {/* The sidebar has this button from md up; phones only get bottom tabs. */}
          <Link
            to={last ? `/scene/${last.slug}` : "/scenes"}
            className={cn(buttonVariants({ size: "lg" }), "w-full md:hidden")}
          >
            <Play className="fill-current" aria-hidden />
            {last ? "Continue practicing" : "Start practicing"}
          </Link>
        </header>

        {data.status === "loading" && <ProgressSkeleton />}
        {data.status === "error" && <ErrorState error={data.error} onRetry={data.reload} />}
        {data.status === "success" && <ProgressBody {...data.data} />}
      </main>
    </div>
  );
}

function ProgressBody({
  stats,
  progress,
  favorites,
  scenes,
}: {
  stats: StatsDto;
  progress: SceneProgressDto[];
  favorites: FavoriteDto[];
  scenes: Map<string, Scene>;
}) {
  return (
    <>
      <ShadowCore stats={stats} progress={progress} scenes={scenes} />

      <EnergyWaveform days={stats.days} />

      <StreakTracker stats={stats} />

      <SceneLibrary progress={progress} favorites={favorites} scenes={scenes} />
    </>
  );
}

function ProgressSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading progress">
      <div className="skeleton h-[560px] rounded-2xl lg:h-[480px]" />
      <div className="skeleton h-72 rounded-2xl" />
      <div className="skeleton h-64 rounded-2xl" />
    </div>
  );
}

// ───────────────────────────── helpers ─────────────────────────────

function plural(n: number, word: string) {
  return n === 1 ? word : `${word}s`;
}

function formatMinutes(m: number) {
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

function summary(stats: StatsDto, scenes: number) {
  if (stats.totalMinutes === 0) return "Your streaks, practice time and scenes will show up here after your first session.";
  return `${formatMinutes(stats.totalMinutes)} of shadowing across ${scenes} ${plural(scenes, "scene")}. Every line counts.`;
}
