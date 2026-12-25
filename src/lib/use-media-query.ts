import { useSyncExternalStore } from "react";

interface UseMediaQueryOptions {
  query: string;
}

/**
 * Whether a media query matches. The browser is the store: React asks it for the answer and hears
 * of changes, so there is no copy in state to fall behind. Only for what CSS can't do, such as
 * rendering another component; anything that only looks different is a class.
 */
export function useMediaQuery({ query }: UseMediaQueryOptions) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
  );
}
