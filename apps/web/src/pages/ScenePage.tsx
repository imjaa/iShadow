import { AnimatePresence } from "framer-motion";
import { CheckCircle2, ChevronDown, ChevronUp, Heart, Lock } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useClock, type PlaybackClock } from "@/lib/playback-clock";
import { Link, useLocation, useParams } from "react-router";
import { type CueLine, type Scene, findCurrentCueIndex, getNextCueIndex, getPrevCueIndex } from "@ishadow/shared";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useLastScene } from "@/hooks/useLastScene";
import { useLoopLine } from "@/hooks/useLoopLine";
import { useFavorite, usePractice } from "@/hooks/usePractice";
import { usePlayer } from "@/hooks/usePlayer";
import { useScene } from "@/hooks/useScene";
import { useSubtitles } from "@/hooks/useSubtitles";
import { cn } from "@/lib/utils";
import { parseYouTubeId } from "@/lib/youtube";
import { ErrorState } from "@/components/ErrorState";
import { LoopControls } from "@/components/LoopControls";
import { PostSceneFeedback } from "@/components/scene/PostSceneFeedback";
import { PageToolbar } from "@/components/shell/PageToolbar";
import type { Shortcut } from "@/components/shell/ShortcutsPopover";
import { PageMeta } from "@/components/PageMeta";
import { SCENES_PATH } from "@/lib/routes";
import { type DockRect, VideoPlayer } from "@/components/player/VideoPlayer";
import { RecordStudio } from "@/components/record/RecordStudio";
import { RecordingComingSoonDialog } from "@/components/coming-soon/RecordingComingSoon";
import { FEATURES } from "@/lib/features";
import { MovieCameraIcon } from "@/components/icons/MovieCameraIcon";
import { useSceneEnd } from "@/hooks/useSceneEnd";
import { SubtitlePanel } from "@/components/subtitles/SubtitlePanel";
import { DifficultyBadge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { signInPath } from "@/lib/auth";

const EMPTY: CueLine[] = [];

export function ScenePage() {
  const { slug = "" } = useParams();
  const scene = useScene(slug);

  if (scene.status === "loading") {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="aspect-video w-full max-w-4xl animate-pulse rounded-xl bg-night" />
      </div>
    );
  }
  if (scene.status === "error") {
    return (
      <div className="px-4 py-20">
        <ErrorState error={scene.error} onRetry={scene.reload} />
      </div>
    );
  }
  return (
    <>
      <PageMeta title={`${scene.data.title} · ${scene.data.character} · iShadow`} description={`Shadow ${scene.data.character} in ${scene.data.show}: "${scene.data.title}".`} />
      <SceneView key={scene.data.id} scene={scene.data} />
    </>
  );
}

function SceneView({ scene }: { scene: Scene }) {
  const { remember } = useLastScene();
  // Signed out: watch and read along only; looping, recording and saving need an account.
  const { isLocked } = useAuth();
  const location = useLocation();
  const unlockTo = signInPath(location.pathname);
  useEffect(() => remember({ slug: scene.slug, title: scene.title }), [remember, scene.slug, scene.title]);
  const subs = useSubtitles(scene.subtitlesUrl);
  const cues = subs.data ?? EMPTY;
  const player = usePlayer({ durationHint: scene.durationSec, youtubeId: parseYouTubeId(scene.videoUrl) });
  const loop = useLoopLine(player, cues);
  const practice = usePractice(scene.id, player, cues, loop.status);
  const [studio, setStudio] = useState<{ cueIndex: number } | null>(null);
  /** "Coming soon" modal shown instead of the studio while recording is switched off. */
  const [soon, setSoon] = useState(false);
  /** Set while the duet studio pins the player over its "Live scene" slot (YouTube tab capture). */
  const [dock, setDock] = useState<DockRect | null>(null);

  const seekToCue = useCallback(
    (i: number) => {
      const cue = cues[i];
      if (!cue) return;
      player.seek(cue.start);
      void player.play();
    },
    [cues, player],
  );

  const prevLine = useCallback(() => {
    const i = getPrevCueIndex(cues, player.clock.getTime());
    if (i >= 0) player.seek(cues[i]!.start);
  }, [cues, player]);

  const nextLine = useCallback(() => {
    const i = getNextCueIndex(cues, player.clock.getTime());
    if (i >= 0) player.seek(cues[i]!.start);
  }, [cues, player]);

  const openStudio = useCallback(() => {
    player.pause();
    if (!FEATURES.recording) {
      setSoon(true); // leave the line loop as it was
      return;
    }
    loop.disable();
    setStudio({ cueIndex: Math.max(0, findCurrentCueIndex(cues, player.clock.getTime())) });
  }, [loop, player, cues]);

  const closeSoon = useCallback(() => setSoon(false), []);

  // Skip outros: stop 3 s after the last line and rewind (the duet studio drives playback itself).
  useSceneEnd(player, cues, practice.triggerCompletion, !studio);

  useKeyboardShortcuts(
    {
      Space: player.toggle,
      ArrowLeft: prevLine,
      ArrowRight: nextLine,
      ...(isLocked ? {} : { KeyL: loop.toggle, KeyR: openStudio }),
    },
    !studio && !soon,
  );

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <PageToolbar
        back={isLocked ? { to: "/", label: "Back to home" } : { to: SCENES_PATH, label: "Back to scenes" }}
        crumbs={isLocked ? [{ label: "Demo" }, { label: scene.title }] : [{ label: "Scenes", to: SCENES_PATH }, { label: scene.title }]}
        shortcuts={isLocked ? SCENE_SHORTCUTS.slice(0, 2) : SCENE_SHORTCUTS}
        actions={
          isLocked ? (
            <Link to={unlockTo} className={cn(buttonVariants(), "px-4")} title="Sign in to record a duet" aria-label="Record (sign in to unlock)">
              <Lock aria-hidden /> Record
            </Link>
          ) : (
            <Button onClick={openStudio} title="Record a duet (R)" className="px-4">
              <MovieCameraIcon /> Record
            </Button>
          )
        }
      />

      <main className="flex min-h-0 w-full flex-1 flex-col gap-5 pb-5 pt-4 sm:px-6 sm:pt-5 lg:flex-row lg:gap-7 lg:pb-6">
        {/* Video + controls */}
        <section className="scene-main-col flex shrink-0 flex-col gap-5">
          {/*
            Careful with z-index here: a flex item with a z-index creates a stacking context even
            when it isn't positioned, which would trap the docked player (z-70) below the studio (z-50).
          */}
          <div className={cn("sticky top-0 bg-void sm:static", dock ? "z-auto" : "z-10 sm:z-auto")}>
            <VideoPlayer scene={scene} player={player} cues={cues} loop={loop} dock={dock} className="rounded-none border-x-0 sm:rounded-xl sm:border-x" />
          </div>

          <div className="flex flex-col gap-5 px-4 sm:px-0">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ember-500">
                  {scene.show} <span className="text-ember-500/50">·</span> {scene.character}
                </p>
                <h1 className="mt-1.5 font-display text-4xl leading-[0.95] tracking-display text-steel-50 sm:text-5xl">{scene.title}</h1>
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <FavoriteButton sceneId={scene.id} />
                <DifficultyBadge difficulty={scene.difficulty} className="px-3 py-1 text-xs" />
              </div>
            </div>
            {practice.progress && practice.progress.completedLines.length > 0 && cues.length > 0 && (
              <p className="-mt-2 flex items-center gap-1.5 text-sm text-steel-400">
                <CheckCircle2 className="size-4 text-emerald-400" />
                {Math.min(practice.progress.completedLines.length, cues.length)} of {cues.length} lines practiced
                {practice.progress.timesCompleted > 0 && <span className="text-steel-400">· completed {practice.progress.timesCompleted}×</span>}
              </p>
            )}

            {/* Micro-feedback after a play-through (once per scene per session) */}
            <PostSceneFeedback sceneId={scene.id} completions={practice.completions} isPlaying={player.isPlaying} />

            <div className="rounded-xl border border-white/[0.07] bg-night/70 p-2.5 sm:p-3">
              {isLocked ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="pointer-events-none opacity-40" aria-hidden inert>
                    <LoopControls loop={loop} disabled />
                  </div>
                  <Link to={unlockTo} className="inline-flex h-9 items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-3.5 text-sm text-steel-200 transition-colors hover:border-ember-500/50 hover:text-steel-50">
                    <Lock className="size-3.5" aria-hidden /> Sign in to loop lines
                  </Link>
                </div>
              ) : (
                <LoopControls loop={loop} disabled={cues.length === 0} />
              )}
            </div>
          </div>
        </section>

        {/* Script */}
        <aside aria-label="Script" className="scene-script mx-4 flex h-[48vh] min-h-[272px] flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-night/70 sm:mx-0 lg:min-h-0 lg:min-w-[456px] lg:flex-1">
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] pl-5 pr-2">
            <h2 className="font-display text-xl tracking-[0.12em] text-steel-100">Script</h2>
            <ScriptNav clock={player.clock} cues={cues} onPrev={prevLine} onNext={nextLine} />
          </div>
          <SubtitlePanel
            className="flex-1"
            cues={cues}
            clock={player.clock}
            loading={subs.status === "loading"}
            error={subs.error}
            loopStatus={loop.status}
            loopRepeats={loop.repeats}
            practiced={practice.practiced}
            onSelect={(i) => {
              seekToCue(i);
              if (loop.enabled) loop.enable(i);
            }}
          />
        </aside>
      </main>

      <RecordingComingSoonDialog open={soon} onClose={closeSoon} />

      <AnimatePresence>
        {studio && (
          <RecordStudio
            scene={scene}
            player={player}
            cues={cues}
            initialCueIndex={studio.cueIndex}
            onDockChange={setDock}
            onClose={() => {
              setDock(null);
              setStudio(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/** Heart toggle. Guests are invited to create an account (favorites are saved to it). */
function FavoriteButton({ sceneId }: { sceneId: string }) {
  const fav = useFavorite(sceneId);
  const location = useLocation();
  const cls = "grid size-9 place-items-center rounded-full border border-white/[0.08] transition-colors hover:border-white/20";
  if (!fav.signedIn) {
    return (
      <Link to={`/sign-up?next=${encodeURIComponent(location.pathname)}`} className={cn(cls, "relative text-steel-500 hover:text-ember-400")} title="Sign up to save favorites" aria-label="Favorite (sign up to unlock)">
        <Heart className="size-4" />
        <span aria-hidden className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-night text-steel-400 ring-1 ring-white/[0.1]">
          <Lock className="size-2.5" strokeWidth={2.25} />
        </span>
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={() => void fav.toggle()}
      disabled={fav.busy}
      className={cn(cls, fav.isFavorite ? "border-ember-500/40 text-ember-500" : "text-steel-400 hover:text-ember-400")}
      aria-pressed={fav.isFavorite}
      aria-label={fav.isFavorite ? "Remove from favorites" : "Add to favorites"}
      title={fav.isFavorite ? "Remove from favorites" : "Add to favorites"}
    >
      <Heart className={cn("size-4", fav.isFavorite && "fill-current")} />
    </button>
  );
}

/** "3 / 30" line counter + previous/next line (same as ← / →). */
function ScriptNav({ clock, cues, onPrev, onNext }: { clock: PlaybackClock; cues: CueLine[]; onPrev: () => void; onNext: () => void }) {
  const current = useClock(clock, (t) => findCurrentCueIndex(cues, t));
  const navBtn =
    "grid size-8 place-items-center rounded-md text-steel-400 transition-colors hover:bg-white/[0.06] hover:text-steel-50 disabled:pointer-events-none disabled:opacity-30";
  return (
    <div className="flex items-center gap-1">
      <span className="mr-1 font-mono text-[13px] tabular-nums text-steel-300" aria-live="polite">
        {cues.length ? current + 1 : 0} <span className="text-steel-600">/</span> {cues.length}
      </span>
      <button type="button" className={navBtn} onClick={onPrev} disabled={cues.length === 0} aria-label="Previous line" aria-keyshortcuts="ArrowLeft" title="Previous line (←)">
        <ChevronUp className="size-4" />
      </button>
      <button type="button" className={navBtn} onClick={onNext} disabled={cues.length === 0} aria-label="Next line" aria-keyshortcuts="ArrowRight" title="Next line (→)">
        <ChevronDown className="size-4" />
      </button>
    </div>
  );
}

const SCENE_SHORTCUTS: Shortcut[] = [
  { keys: ["Space"], label: "Play / pause" },
  { keys: ["←", "→"], label: "Previous / next line" },
  { keys: ["L"], label: "Loop current line" },
  { keys: ["R"], label: "Record duet" },
];
