import { motion } from "framer-motion";
import { Clock, Play } from "lucide-react";
import { Link } from "react-router";
import { type Scene, formatTime } from "@ishadow/shared";
import { DifficultyBadge } from "./ui/badge";

/** Cinematic 16:9 poster card. Zooms the poster and reveals a play cue on hover or focus. */
export function SceneCard({ scene, index = 0 }: { scene: Scene; index?: number }) {
  return (
    <motion.div
      className="h-full"
      layout="position"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.14 } }}
      transition={{ delay: Math.min(index, 8) * 0.06, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        to={`/scene/${scene.slug}`}
        aria-label={`${scene.title}: ${scene.character} in ${scene.show}, ${scene.difficulty}, ${formatTime(scene.durationSec)}`}
        className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-glass bg-night transition-[border-color,box-shadow,transform] duration-base ease-out hover:border-ember-500/30 hover:shadow-ember active:scale-[0.99]"
      >
        <div className="relative aspect-video shrink-0 overflow-hidden bg-iron">
          <img
            src={scene.posterUrl}
            alt=""
            loading={index < 3 ? "eager" : "lazy"}
            decoding="async"
            className="size-full object-cover transition-transform duration-slow ease-out group-hover:scale-105 group-focus-visible:scale-105"
          />
          {/* Scrim: keeps badges readable and blends the poster into the card. */}
          <div className="absolute inset-0 bg-gradient-to-t from-night via-night/10 to-void/40" />
          <div className="absolute inset-0 bg-void/30 opacity-0 transition-opacity duration-base group-hover:opacity-100 group-focus-visible:opacity-100" />

          <div className="absolute inset-0 grid place-items-center">
            <span className="grid size-14 scale-90 place-items-center rounded-full bg-ember-500 text-void opacity-0 shadow-ember-lg transition-[opacity,transform] duration-base ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100">
              <Play className="ml-0.5 size-6 fill-current" aria-hidden />
            </span>
          </div>

          <DifficultyBadge difficulty={scene.difficulty} className="absolute left-3 top-3 bg-void/75 backdrop-blur-md" />
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-glass bg-void/75 px-2 py-0.5 font-mono text-xs leading-5 text-steel-100 backdrop-blur-md">
            <Clock className="size-3" aria-hidden /> {formatTime(scene.durationSec)}
          </span>

          {/* Character line on the scrim */}
          <p className="absolute inset-x-4 bottom-2 truncate text-sm font-medium text-steel-100 [text-shadow:0_1px_8px_theme(colors.void/80%)]">
            {scene.character}
          </p>
        </div>

        <div className="flex flex-1 flex-col p-4 pt-3">
          <p className="truncate text-xs font-semibold uppercase tracking-wide text-ember-500">{scene.show}</p>
          {/* Always reserve two title lines so every card is the same height. */}
          <h3 className="line-clamp-2 h-[2.2em] font-display text-3xl leading-[1.1] tracking-display text-steel-50" title={scene.title}>
            {scene.title}
          </h3>
          {scene.tags.length > 0 && (
            <div className="mt-auto flex h-6 flex-wrap gap-1.5 overflow-hidden pt-3 [box-sizing:content-box]">
              {scene.tags.slice(0, 4).map((t) => (
                <span key={t} className="rounded-full bg-white/[0.04] px-2 py-0.5 text-xs text-steel-400">
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}

/** Placeholder with the card's exact proportions, so nothing shifts when scenes load. */
export function SceneCardSkeleton() {
  return (
    <div aria-hidden className="flex h-full flex-col overflow-hidden rounded-lg border border-glass bg-night">
      <div className="skeleton aspect-video" />
      <div className="space-y-2.5 p-4 pt-3">
        <div className="skeleton h-3 w-24 rounded-sm" />
        <div className="skeleton h-7 w-4/5 rounded-sm" />
        <div className="skeleton h-7 w-1/2 rounded-sm" />
        <div className="flex gap-1.5 pt-1.5">
          <div className="skeleton h-6 w-20 rounded-full" />
          <div className="skeleton h-6 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}
