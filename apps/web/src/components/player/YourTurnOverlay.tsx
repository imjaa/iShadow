import { AnimatePresence, motion } from "framer-motion";
import { Mic } from "lucide-react";
import type { LoopHandle } from "@/hooks/useLoopLine";

/** Shown during the loop's pause: prompts the user to say the line out loud. */
export function YourTurnOverlay({ loop }: { loop: LoopHandle }) {
  const s = loop.status;
  const show = s?.phase === "gap" && s.gapSec > 0;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key={`${s.cueIndex}-${s.completed}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 grid place-items-center bg-void/40 backdrop-blur-[2px]"
        >
          <div className="flex flex-col items-center gap-3">
            <motion.div
              animate={{ scale: [1, 1.12, 1] }}
              transition={{ duration: 1.2, repeat: Infinity }}
              className="grid size-16 place-items-center rounded-full bg-ember-500/15 ring-1 ring-ember-500/50"
            >
              <Mic className="size-7 text-ember-400" />
            </motion.div>
            <p className="font-display text-3xl tracking-display text-steel-50">Your turn</p>
            <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full bg-ember-500"
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: s.gapSec, ease: "linear" }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
