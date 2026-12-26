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
    <div className="short:left-auto short:right-0 short:w-(--dock-w) short:items-end short:pl-0 pointer-events-none absolute right-(--sheet-w,0px) bottom-0 left-0 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-[right] duration-500 ease-out">
      <motion.div
        ref={ref}
        layout
        transition={{ type: "spring", stiffness: 380, damping: 34 }}
        className="border-border bg-card/80 shadow-shade @container pointer-events-auto w-full max-w-xl overflow-hidden rounded-3xl border p-3 shadow-2xl backdrop-blur-xl has-data-bar:max-w-5xl has-data-bar:rounded-2xl has-data-bar:p-2.5 sm:p-4"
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
