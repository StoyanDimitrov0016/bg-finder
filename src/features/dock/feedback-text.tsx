import { AnimatePresence, motion } from "motion/react";
import type { FeedbackLine } from "./feedback";

const TONES = {
  good: "text-success",
  bad: "text-destructive",
  info: "text-warning",
  muted: "text-foreground/85",
};

interface FeedbackTextProps {
  line: FeedbackLine | null;
}

/** The reaction to the last answer: it fades after a moment unless it's `sticky`. */
export function FeedbackText({ line }: FeedbackTextProps) {
  return (
    <output className="relative block flex-1 text-center text-sm font-medium">
      <AnimatePresence mode="popLayout">
        {line && (
          <motion.div
            key={line.nonce}
            className={TONES[line.tone]}
            initial={{ opacity: 0, y: 6 }}
            animate={line.sticky ? { opacity: 1, y: 0 } : { opacity: [0, 1, 1, 0], y: 0 }}
            // Its own timing: on the slow fade below, it would show through the next message.
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={
              line.sticky ? { duration: 0.2 } : { duration: 2.4, times: [0, 0.08, 0.8, 1] }
            }
          >
            {line.text}
          </motion.div>
        )}
      </AnimatePresence>
    </output>
  );
}
