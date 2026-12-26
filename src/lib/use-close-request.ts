import { useEffect, useEffectEvent } from "react";

/** Not in TypeScript's own list yet. */
interface CloseWatcherLike extends EventTarget {
  destroy(): void;
}

declare global {
  interface Window {
    /** Safari has none; an iPhone has no Back button to answer either. */
    CloseWatcher?: new () => CloseWatcherLike;
  }
}

interface UseCloseRequestOptions {
  open: boolean;
  onClose: () => void;
}

/** Lets a phone's Back button close what is open, instead of leaving the page. */
export function useCloseRequest({ open, onClose }: UseCloseRequestOptions) {
  const close = useEffectEvent(onClose);

  useEffect(
    function answerBack() {
      if (!open || !window.CloseWatcher) {
        return;
      }

      const watcher = new window.CloseWatcher();
      watcher.addEventListener("close", () => close());
      return function stopWatching() {
        watcher.destroy();
      };
    },
    [open],
  );
}
