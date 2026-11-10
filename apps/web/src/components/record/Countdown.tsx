import { AnimatePresence, motion } from "framer-motion";

export function Countdown({ value, active }: { value: number; active: boolean }) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none absolute inset-0 grid place-items-center bg-void/50 backdrop-blur-sm"
        >
          <AnimatePresence mode="popLayout">
            <motion.span
              key={value}
              initial={{ scale: 1.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 20 }}
              className="font-display text-[9rem] leading-none text-steel-50 [text-shadow:0_0_60px_rgba(255,138,31,.6)]"
            >
              {value}
            </motion.span>
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
