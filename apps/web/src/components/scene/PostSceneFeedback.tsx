import type { FeedbackRating, FeedbackReason } from "@ishadow/shared/api";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const AUTO_DISMISS_MS = 15_000;
const THANKS_MS = 1_200;
const SPRING = { type: "spring", stiffness: 420, damping: 34 } as const;

const RATINGS: { rating: FeedbackRating; emoji: string; label: string }[] = [
  { rating: "rough", emoji: "👎", label: "Rough" },
  { rating: "good", emoji: "👍", label: "Good" },
  { rating: "loved", emoji: "🔥", label: "Loved it" },
];

const CHIPS: Record<"rough" | "loved", { reason: FeedbackReason; emoji: string; label: string }[]> = {
  rough: [
    { reason: "too_fast", emoji: "🐢", label: "Too fast" },
    { reason: "muffled_audio", emoji: "🔊", label: "Muffled audio" },
    { reason: "hard_vocabulary", emoji: "📖", label: "Hard vocabulary" },
  ],
  loved: [
    { reason: "great_acting", emoji: "🎭", label: "Great acting" },
    { reason: "perfect_pace", emoji: "🎯", label: "Perfect pace" },
    { reason: "clear_accent", emoji: "🗣️", label: "Clear accent" },
  ],
};

type Phase = "hidden" | "ask" | "rough" | "loved" | "thanks";

const sessionKey = (sceneId: string) => `ishadow:scene-feedback:${sceneId}`;
function alreadyAsked(sceneId: string) {
  try {
    return sessionStorage.getItem(sessionKey(sceneId)) === "1";
  } catch {
    return false;
  }
}
function markAsked(sceneId: string) {
  try {
    sessionStorage.setItem(sessionKey(sceneId), "1");
  } catch {
    /* storage blocked: the in-memory flag still caps it for this page view */
  }
}

/**
 * Sub-5-second micro-feedback shown right after a play-through of the scene, once
 * playback has stopped.
 * At most once per scene per browser session; fades away after 15 s untouched or
 * when playback starts again.
 */
export function PostSceneFeedback({ sceneId, completions, isPlaying }: { sceneId: string; completions: number; isPlaying: boolean }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("hidden");
  const askedHere = useRef(false);

  // Trigger: a new completion, unless already asked this session. It waits until playback
  // stops (the scene end rewinds 3 s after the last line), so it slides in once, after the
  // video has settled, instead of mid-playback right before the rewind jump.
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (completions === 0 || askedHere.current || alreadyAsked(sceneId)) return;
    askedHere.current = true;
    markAsked(sceneId);
    setPending(true);
  }, [completions, sceneId]);
  useEffect(() => {
    if (!pending || isPlaying) return;
    setPending(false);
    setPhase("ask");
  }, [pending, isPlaying]);

  // Auto-dismiss after 15 s without interaction (the timer restarts on every step change).
  useEffect(() => {
    if (phase === "hidden" || phase === "thanks") return;
    const t = setTimeout(() => setPhase("hidden"), AUTO_DISMISS_MS);
    return () => clearTimeout(t);
  }, [phase]);

  // Play / replay pressed while the widget is up: get out of the way.
  const wasPlaying = useRef(isPlaying);
  useEffect(() => {
    if (isPlaying && !wasPlaying.current && phase !== "hidden" && phase !== "thanks") setPhase("hidden");
    wasPlaying.current = isPlaying;
  }, [isPlaying, phase]);

  // "Thanks" slides closed on its own.
  useEffect(() => {
    if (phase !== "thanks") return;
    const t = setTimeout(() => setPhase("hidden"), THANKS_MS);
    return () => clearTimeout(t);
  }, [phase]);

  const submit = useCallback(
    (rating: FeedbackRating, reason?: FeedbackReason) => {
      setPhase("thanks");
      // Fire and forget: feedback must never get in the way of practice.
      api.submitSceneFeedback(sceneId, reason ? { rating, reason } : { rating }).catch(() => undefined);
    },
    [sceneId],
  );

  const pick = (rating: FeedbackRating) => (rating === "good" ? submit("good") : setPhase(rating));
  const chips = phase === "rough" || phase === "loved" ? CHIPS[phase] : null;

  return (
    <AnimatePresence initial={false}>
      {phase !== "hidden" && (
        <motion.section
          key="feedback"
          aria-label="Scene feedback"
          initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, height: "auto", y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
          transition={reduce ? { duration: 0.2 } : SPRING}
          className="overflow-hidden"
        >
          <div className="rounded-xl border border-white/[0.08] bg-night/80 p-3 text-steel-200 backdrop-blur-md">
            <AnimatePresence mode="wait" initial={false}>
              {phase === "thanks" ? (
                <motion.p
                  key="thanks"
                  role="status"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={SPRING}
                  className="flex min-h-9 items-center justify-center gap-2 text-sm font-medium text-steel-100"
                >
                  <span className="grid size-6 place-items-center rounded-full bg-moss/15 text-moss">
                    <Check className="size-4" strokeWidth={2.5} aria-hidden />
                  </span>
                  Thanks for the feedback!
                </motion.p>
              ) : (
                <motion.div key="ask" initial={false} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                    <p className="text-sm font-medium text-steel-100">How was practicing this scene?</p>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Rating">
                      {RATINGS.map(({ rating, emoji, label }) => {
                        const selected = phase === rating;
                        return (
                          <button
                            key={rating}
                            type="button"
                            onClick={() => pick(rating)}
                            aria-pressed={selected}
                            className={cn(
                              "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-[background-color,border-color,color,transform] duration-fast active:scale-95",
                              selected
                                ? "border-ember-500/60 bg-ember-500/15 text-steel-50"
                                : "border-white/[0.1] bg-white/[0.04] text-steel-200 hover:border-white/[0.2] hover:bg-white/[0.08] hover:text-steel-50",
                            )}
                          >
                            <span aria-hidden>{emoji}</span>
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => setPhase("hidden")}
                      aria-label="Dismiss feedback"
                      className="ml-auto grid size-8 shrink-0 place-items-center rounded-full text-steel-400 transition-colors hover:bg-white/[0.08] hover:text-steel-50"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>

                  {/* Step 2: one-tap reason chips for Rough / Loved it */}
                  <AnimatePresence initial={false} mode="wait">
                    {chips && (
                      <motion.div
                        key={phase}
                        initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        animate={reduce ? { opacity: 1 } : { opacity: 1, height: "auto" }}
                        exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={reduce ? { duration: 0.15 } : SPRING}
                        className="overflow-hidden"
                      >
                        <div className="flex flex-wrap items-center gap-2 pt-3" role="group" aria-label={phase === "rough" ? "What made it rough?" : "What did you love?"}>
                          <span className="mr-1 text-xs text-steel-400">{phase === "rough" ? "What made it rough?" : "What did you love?"}</span>
                          {chips.map(({ reason, emoji, label }, i) => (
                            <motion.button
                              key={reason}
                              type="button"
                              onClick={() => submit(phase as "rough" | "loved", reason)}
                              initial={reduce ? false : { opacity: 0, x: -6 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={reduce ? { duration: 0 } : { ...SPRING, delay: i * 0.04 }}
                              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.1] bg-void/50 px-3 text-xs text-steel-200 transition-colors hover:border-ember-500/50 hover:bg-ember-500/10 hover:text-steel-50"
                            >
                              <span aria-hidden>{emoji}</span>
                              {label}
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
