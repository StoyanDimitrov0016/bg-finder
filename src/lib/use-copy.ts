import { useEffect, useState } from "react";

/** How long "copied" stays on screen. */
const COPIED_MS = 1800;

/** Copies text, and says for a moment that it did. */
export function useCopy() {
  const [copied, setCopied] = useState(false);

  useEffect(
    function clearCopied() {
      if (!copied) {
        return;
      }

      const timer = setTimeout(() => setCopied(false), COPIED_MS);
      return function stopClearing() {
        clearTimeout(timer);
      };
    },
    [copied],
  );

  async function write(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // The clipboard can be blocked; what is copied is always on screen too.
    }
  }

  return { copied, copy: (text: string) => void write(text) };
}
