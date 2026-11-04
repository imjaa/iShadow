import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Play } from "lucide-react";
import type { CueLine, Scene } from "@shadowspeak/shared";
import type { PlayerHandle } from "@/hooks/usePlayer";
import type { LoopHandle } from "@/hooks/useLoopLine";
import { cn } from "@/lib/utils";
import { parseYouTubeId } from "@/lib/youtube";
import { PlayerControls } from "./PlayerControls";
import { YourTurnOverlay } from "./YourTurnOverlay";

export function VideoPlayer({
  scene,
  player,
  cues,
  loop,
  className,
}: {
  scene: Scene;
  player: PlayerHandle;
  cues: CueLine[];
  loop: LoopHandle;
  className?: string;
}) {
  const isYouTube = parseYouTubeId(scene.videoUrl) !== null;

  return (
    <div className={cn("overflow-hidden rounded-xl border border-white/[0.07] bg-night shadow-[0_24px_60px_-30px_rgba(0,0,0,.9)]", className)}>
    <div className="group relative aspect-video w-full cursor-pointer overflow-hidden bg-black" onClick={player.toggle}>
      {isYouTube ? (
        // The iframe ignores pointer events so clicks reach our own overlay controls.
        <div
          ref={player.ytHostRef}
          className={cn(
            "pointer-events-none absolute inset-0 [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:size-full",
            player.mode === "demo" && "invisible",
          )}
        />
      ) : (
      <video
        ref={player.videoRef}
        src={scene.videoUrl}
        poster={scene.posterUrl}
        crossOrigin="anonymous"
        playsInline
        preload="auto"
        controls={false}
        disablePictureInPicture
        className={cn("absolute inset-0 size-full object-contain", player.mode === "demo" && "invisible")}
      />
      )}

      {player.mode === "demo" && (
        <div className="absolute inset-0 overflow-hidden">
          <img src={scene.posterUrl} alt="" className="size-full animate-ken-burns object-cover opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-void/30" />
          <div className="glass absolute left-3 top-3 rounded-full px-3 py-1 text-[11px] font-medium text-steel-300">
            {isYouTube
              ? player.youtubeError === 101 || player.youtubeError === 150
                ? "This video's owner doesn't allow it to play outside YouTube: demo mode"
                : player.youtubeError === 100
                  ? "This YouTube video was removed or made private: demo mode"
                  : "YouTube video unavailable: demo mode"
              : <>Demo mode: add <code className="text-ember-400">video.mp4</code> to play the real scene</>}
          </div>
        </div>
      )}

      {/* vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,.55))]" />

      <AnimatePresence>
        {(player.mode === "loading" || player.isBuffering) && (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 grid place-items-center"
          >
            <Loader2 className="size-8 animate-spin text-steel-300" />
          </motion.div>
        )}

        {!player.isPlaying && player.mode !== "loading" && loop.status?.phase !== "gap" && (
          <motion.div
            key="bigplay"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.15 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-none absolute inset-0 grid place-items-center"
          >
            <div className="glass grid size-16 place-items-center rounded-full sm:size-20">
              <Play className="ml-1 size-7 fill-steel-50 text-steel-50 sm:size-8" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <YourTurnOverlay loop={loop} />
    </div>

    {/* controls live under the picture, not over it */}
    <div className="border-t border-white/[0.06]">
      <PlayerControls player={player} cues={cues} />
    </div>
    </div>
  );
}
