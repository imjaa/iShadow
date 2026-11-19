import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Play } from "lucide-react";
import type { CueLine, Scene } from "@ishadow/shared";
import type { PlayerHandle } from "@/hooks/usePlayer";
import type { LoopHandle } from "@/hooks/useLoopLine";
import { cn } from "@/lib/utils";
import { parseYouTubeId } from "@/lib/youtube";
import { PlayerControls } from "./PlayerControls";
import { YourTurnOverlay } from "./YourTurnOverlay";

/** Viewport rect the picture frame is pinned to while docked in the duet studio. */
export interface DockRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function VideoPlayer({
  scene,
  player,
  cues,
  loop,
  dock,
  className,
}: {
  scene: Scene;
  player: PlayerHandle;
  cues: CueLine[];
  loop: LoopHandle;
  /**
   * When set, the picture frame is pinned (position: fixed) over the studio's
   * "Live scene" slot so tab capture can record it. We reposition it instead of
   * moving it in the DOM, which would reload the YouTube iframe. Our own overlays
   * are hidden so they aren't captured.
   */
  dock?: DockRect | null;
  className?: string;
}) {
  const isYouTube = parseYouTubeId(scene.videoUrl) !== null;
  const docked = !!dock;

  return (
    <div className={cn("overflow-hidden rounded-xl border border-white/[0.07] bg-night shadow-[0_24px_60px_-30px_theme(colors.void/90%)]", className)}>
    {/* placeholder keeps the page layout steady while the frame is docked */}
    <div className="relative aspect-video w-full bg-black">
    <div
      ref={player.frameRef}
      className={cn("group absolute inset-0 cursor-pointer overflow-hidden bg-black", docked && "pointer-events-none rounded-lg")}
      style={dock ? { position: "fixed", left: dock.left, top: dock.top, width: dock.width, height: dock.height, zIndex: 70 } : undefined}
      onClick={player.toggle}
    >
      {isYouTube ? (
        /*
          YouTube draws its own overlays inside the iframe (title bar, Share, Watch later,
          "More videos", logo). We can't style them, so we hide them by cropping: the iframe
          is taller than this 16:9 frame, YouTube letterboxes the picture exactly into our
          frame, and its top/bottom overlays fall outside our overflow-hidden box.
          pointer-events-none means YouTube's hover UI never appears and clicks reach our controls.
        */
        <div
          ref={player.ytHostRef}
          className={cn(
            "pointer-events-none absolute inset-0 overflow-hidden",
            "[&_iframe]:absolute [&_iframe]:inset-x-0 [&_iframe]:top-[-140px] [&_iframe]:h-[calc(100%_+_280px)] [&_iframe]:w-full",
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

      {!docked && (
        <>
      {/* If YouTube still reaches its end screen, cover it with the thumbnail. */}
      {isYouTube && player.mode === "youtube" && player.ytEnded && (
        <img src={scene.posterUrl} alt="" className="absolute inset-0 size-full object-cover" />
      )}

      {player.mode === "demo" && (
        <div className="absolute inset-0 overflow-hidden">
          <img src={scene.posterUrl} alt="" className="size-full animate-ken-burns object-cover opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-void/30" />
          <div className="glass absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-medium text-steel-300">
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
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,theme(colors.void/55%))]" />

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
            <div className="grid size-20 place-items-center rounded-full border border-white/10 bg-void/85 shadow-[0_10px_40px_theme(colors.void/60%)] backdrop-blur-xl sm:size-28">
              <Play className="ml-1.5 size-8 fill-steel-50 text-steel-50 sm:size-11" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <YourTurnOverlay loop={loop} />
        </>
      )}
    </div>
    </div>

    {/* controls live under the picture, not over it */}
    <div className="border-t border-white/[0.06]">
      <PlayerControls player={player} cues={cues} loop={loop} />
    </div>
    </div>
  );
}
