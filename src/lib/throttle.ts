interface Throttled {
  /** Runs `task` once the wait since the last run is over; a newer task replaces it. */
  run: (task: () => void) => void;
  cancel: () => void;
}

/** Lets tasks through at most once every `waitMs`, never losing the last one. */
export function createThrottle(waitMs: number): Throttled {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let waiting: (() => void) | null = null;
  let lastRun = 0;

  function flush() {
    const task = waiting;
    timer = null;
    waiting = null;
    lastRun = Date.now();
    task?.();
  }

  return {
    run: (task) => {
      waiting = task;
      timer ??= setTimeout(flush, Math.max(0, lastRun + waitMs - Date.now()));
    },
    cancel: () => {
      if (timer) {
        clearTimeout(timer);
      }
      timer = null;
      waiting = null;
    },
  };
}
