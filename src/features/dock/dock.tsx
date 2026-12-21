import { AnimatePresence, motion, useIsPresent } from "motion/react";
import type { ReactNode, RefObject } from "react";

interface DockProps {
  /** Changes when the content is swapped for another panel. */
  panelKey: string;
  ref: RefObject<HTMLDivElement | null>;
  children: ReactNode;
}

/**
 * The floating card that holds the menu, the prompt and the results: at the bottom centre, or on
 * the right where the screen is too short for it below the map.
 */
export function Dock({ panelKey, ref, children }: DockProps) {
  return (
    <div className="short:left-auto short:w-(--dock-w) short:items-end short:pl-0 pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <motion.div
        ref={ref}
        layout
        transition={{ type: "spring", stiffness: 380, damping: 34 }}
        className="@container pointer-events-auto w-full max-w-xl overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 p-3 shadow-2xl shadow-black/50 backdrop-blur-xl sm:p-4"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <Panel key={panelKey}>{children}</Panel>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

interface PanelProps {
  children: ReactNode;
}

/** One panel of the dock. While it fades out it takes no clicks or focus. */
function Panel({ children }: PanelProps) {
  const present = useIsPresent();

  return (
    <motion.div
      inert={!present}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.22 }}
    >
      {children}
    </motion.div>
  );
}
