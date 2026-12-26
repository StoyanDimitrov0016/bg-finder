import { useEffect, useState } from "react";

/** A server can also just not answer: after this long without a picture, the images are missing. */
const SLOW_MS = 6000;

export interface ImageryHealth {
  /** None of the images are there: something else has to be shown for now. */
  missing: boolean;
  /** The images call it: with true when one has loaded, with false when they gave up on all. */
  report: (loaded: boolean) => void;
}

/** Whether a map's satellite images arrive, while it wants them. */
export function useImageryHealth(wanted: boolean): ImageryHealth {
  const [state, setState] = useState<"waiting" | "there" | "missing">("waiting");
  const waiting = wanted && state === "waiting";

  useEffect(
    function stopWaiting() {
      if (!waiting) {
        return;
      }

      const timer = setTimeout(() => setState("missing"), SLOW_MS);
      return function cancelTimer() {
        clearTimeout(timer);
      };
    },
    [waiting],
  );

  useEffect(
    function startOverNextTime() {
      if (!wanted) {
        return;
      }

      return function forget() {
        setState("waiting");
      };
    },
    [wanted],
  );

  return {
    missing: wanted && state === "missing",
    report: (loaded) => setState(loaded ? "there" : "missing"),
  };
}
