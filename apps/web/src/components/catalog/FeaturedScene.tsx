import { motion } from "framer-motion";
import { Clock, Play } from "lucide-react";
import { Link } from "react-router";
import { type Scene, formatTime } from "@ishadow/shared";
import { DifficultyBadge } from "@/components/ui/badge";

/**
 * Wide cinematic banner at the top of the library: the scene you were last
 * practicing ("Continue practicing") or a featured pick ("Start shadowing").
 */
export function FeaturedScene({ scene, resume }: { scene: Scene; resume: boolean }) {
  return (
    <motion.section
      aria-labelledby="featured-title"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
      className="group relative isolate overflow-hidden rounded-2xl border border-glass bg-night"
    >
      {/* Poster, faded into the panel on the left so the copy stays readable */}
      <img
        src={scene.posterUrl}
        alt=""
        decoding="async"
        className="absolute inset-0 -z-10 size-full object-cover object-[70%_30%] transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-void via-void/80 to-void/10" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-void/90 via-transparent to-transparent" />

      <div className="flex min-h-[18rem] flex-col justify-end gap-4 p-6 sm:min-h-[20rem] sm:p-8 lg:max-w-[60%]">
        <p className="eyebrow">{resume ? "Continue where you left off" : "Featured scene"}</p>
        <div>
          <p className="text-sm font-medium text-steel-300">
            {scene.show} · {scene.character}
          </p>
          <h2 id="featured-title" className="display mt-1 text-4xl sm:text-5xl">
            {scene.title}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DifficultyBadge difficulty={scene.difficulty} className="bg-void/75 backdrop-blur-md" />
          <span className="inline-flex items-center gap-1 rounded-full border border-glass bg-void/75 px-2.5 py-0.5 font-mono text-xs leading-5 text-steel-100 backdrop-blur-md">
            <Clock className="size-3" aria-hidden /> {formatTime(scene.durationSec)}
          </span>
          {scene.tags.slice(0, 2).map((t) => (
            <span key={t} className="hidden rounded-full bg-white/[0.06] px-2.5 py-0.5 text-xs leading-5 text-steel-300 sm:inline">
              #{t}
            </span>
          ))}
        </div>
        <div className="pt-1">
          <Link to={`/scene/${scene.slug}`} className="btn-primary h-12 px-6 text-[15px]">
            <Play className="size-4" fill="currentColor" strokeWidth={1.75} aria-hidden />
            {resume ? "Continue practicing" : "Start shadowing"}
          </Link>
        </div>
      </div>
    </motion.section>
  );
}

export function FeaturedSceneSkeleton() {
  return <div aria-hidden className="skeleton min-h-[18rem] rounded-2xl sm:min-h-[20rem]" />;
}
