import { AnimatePresence, motion } from "motion/react";
import { useGame } from "~/game/game-context";
import { countdownLeft } from "~/game/scoreboard";

/** The 3-2-1 before a timed "name all" round, big over the map. */
export function Countdown() {
  const left = countdownLeft(useGame());

  return (
    <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center">
      <AnimatePresence mode="popLayout">
        <motion.div
          key={left}
          initial={{ scale: 1.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.6, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 22 }}
          className="text-foreground text-9xl font-bold tabular-nums drop-shadow-[0_8px_24px_rgb(0_0_0/0.6)]"
        >
          {left}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
