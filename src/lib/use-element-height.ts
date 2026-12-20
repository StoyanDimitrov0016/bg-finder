import { type RefObject, useEffect, useState } from "react";

interface UseElementHeightOptions {
  ref: RefObject<HTMLElement | null>;
}

/** The element's current height in pixels, kept up to date as it resizes. */
export function useElementHeight({ ref }: UseElementHeightOptions) {
  const [height, setHeight] = useState(0);

  useEffect(
    function observeHeight() {
      const element = ref.current;
      if (!element) {
        return;
      }

      const observer = new ResizeObserver(([entry]) => {
        if (entry) {
          setHeight(entry.borderBoxSize[0]?.blockSize ?? entry.contentRect.height);
        }
      });
      observer.observe(element);

      return function stopObservingHeight() {
        observer.disconnect();
      };
    },
    [ref],
  );

  return height;
}
