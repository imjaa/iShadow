import { AnimatePresence, motion } from "framer-motion";

const R = 88;
const CIRC = 2 * Math.PI * R;

/** Pre-roll countdown: big number inside a ring that drains once per second. */
export function Countdown({ value, active, total = 3 }: { value: number; active: boolean; total?: number }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.22 } }}
          exit={{ opacity: 0, transition: { duration: 0.14 } }}
          className="pointer-events-none absolute inset-0 grid place-items-center bg-void/55 backdrop-blur-sm"
        >
          <p className="sr-only" aria-live="assertive">
            Recording in {value}
          </p>
          <div aria-hidden className="relative grid size-52 place-items-center">
            <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90">
              <circle cx="100" cy="100" r={R} fill="none" stroke="currentColor" strokeWidth="6" className="text-white/10" />
              {/* Restarting the key each second re-runs the drain for that second. */}
              <motion.circle
                key={value}
                cx="100"
                cy="100"
                r={R}
                fill="none"
                strokeWidth="6"
                strokeLinecap="round"
                className="stroke-blood drop-shadow-[0_0_10px_theme(colors.blood/70%)]"
                strokeDasharray={CIRC}
                initial={{ strokeDashoffset: CIRC * (1 - value / total) }}
                animate={{ strokeDashoffset: CIRC * (1 - (value - 1) / total) }}
                transition={{ duration: 1, ease: "linear" }}
              />
            </svg>
            <AnimatePresence mode="popLayout">
              <motion.span
                key={value}
                initial={{ scale: 1.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.6, opacity: 0, transition: { duration: 0.14 } }}
                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                className="font-display text-9xl leading-none text-steel-50 [text-shadow:0_0_50px_theme(colors.blood/55%)]"
              >
                {value}
              </motion.span>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
