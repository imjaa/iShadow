import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Mic } from "lucide-react";
import type { LoopHandle } from "@/hooks/useLoopLine";

/**
 * Shown during the loop's pause: prompts the user to say the line out loud.
 * Frost = "your cue". Pulses are dropped under reduced motion (MotionConfig);
 * the countdown bar still shrinks because it carries meaning (time left).
 */
export function YourTurnOverlay({ loop }: { loop: LoopHandle }) {
  const s = loop.status;
  const reduce = useReducedMotion();
  const show = s?.phase === "gap" && s.gapSec > 0;
  return (
    <>
      <p className="sr-only" aria-live="polite">
        {show ? "Your turn. Say the line." : ""}
      </p>
      <AnimatePresence>
        {show && (
          <motion.div
            key={`${s.cueIndex}-${s.completed}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.22 } }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            className="pointer-events-none absolute inset-0 grid place-items-center bg-void/45 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ y: 8, scale: 0.96 }}
              animate={{ y: 0, scale: 1 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="glass flex flex-col items-center gap-3 rounded-xl px-8 py-6"
            >
              <span className="relative grid size-16 place-items-center">
                {!reduce && (
                  <motion.span
                    aria-hidden
                    className="absolute inset-0 rounded-full ring-2 ring-frost/60"
                    animate={{ scale: [1, 1.35], opacity: [0.7, 0] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
                  />
                )}
                <span className="grid size-16 place-items-center rounded-full bg-frost/15 ring-1 ring-frost/50">
                  <Mic className="size-7 text-frost" aria-hidden />
                </span>
              </span>
              <p className="font-display text-3xl tracking-display text-steel-50">Your turn</p>
              <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full origin-left bg-frost"
                  initial={{ scaleX: 1 }}
                  animate={{ scaleX: 0 }}
                  transition={{ duration: s.gapSec, ease: "linear" }}
                  style={{ willChange: "transform" }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
