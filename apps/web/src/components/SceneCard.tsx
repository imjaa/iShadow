import { motion } from "framer-motion";
import { Clock, Play } from "lucide-react";
import { Link } from "react-router";
import { type Scene, formatTime } from "@ishadow/shared";
import { DifficultyBadge } from "./ui/badge";

export function SceneCard({ scene, index = 0 }: { scene: Scene; index?: number }) {
  return (
    <motion.div
      className="h-full"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 * index, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        to={`/scene/${scene.slug}`}
        className="group relative flex h-full flex-col overflow-hidden rounded-xl bg-night ring-1 ring-white/[0.06] transition-shadow duration-300 hover:shadow-ember"
      >
        <div className="relative aspect-video shrink-0 overflow-hidden">
          <img
            src={scene.posterUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-night via-night/20 to-transparent" />
          <div className="absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <span className="grid size-14 place-items-center rounded-full bg-ember-500 text-void shadow-ember">
              <Play className="ml-0.5 size-6 fill-current" />
            </span>
          </div>
          <div className="absolute left-3 top-3 flex gap-2">
            <DifficultyBadge difficulty={scene.difficulty} className="bg-void/75 backdrop-blur-md" />
          </div>
          <span className="glass absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-xs text-steel-200">
            <Clock className="size-3" /> {formatTime(scene.durationSec)}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4 pt-3">
          <p className="truncate text-xs font-semibold uppercase tracking-wide text-ember-500">{scene.show}</p>
          {/* Always reserve exactly two title lines so every card is the same height. */}
          <h3
            className="line-clamp-2 h-[2.2em] font-display text-3xl leading-[1.1] tracking-display text-steel-50"
            title={scene.title}
          >
            {scene.title}
          </h3>
          <p className="mt-1 truncate text-sm text-steel-400">{scene.character}</p>
          {scene.tags.length > 0 && (
            <div className="mt-3 flex h-[22px] flex-wrap gap-1.5 overflow-hidden">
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
