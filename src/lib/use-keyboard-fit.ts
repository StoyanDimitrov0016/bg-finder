import { useEffect } from "react";

/** Less than this is the browser's own bar sliding away, not a keyboard. */
const KEYBOARD_PX = 120;

/**
 * Fits the screen into what a phone's keyboard leaves free. The keyboard covers the page without
 * resizing it, so the browser would push the map and the score out of sight to show the answer
 * field. Sets `data-keyboard` on the page (the `keyboard:` variant) and the free area's size.
 */
export function useKeyboardFit() {
  useEffect(function followVisibleArea() {
    const viewport = window.visualViewport;
    const page = document.documentElement;
    if (!viewport) {
      return;
    }

    const fit = () => {
      // Pinched in, the visible area is small for another reason.
      const zoomed = viewport.scale > 1.01;
      const open = !zoomed && window.innerHeight - viewport.height > KEYBOARD_PX;
      page.toggleAttribute("data-keyboard", open);
      page.style.setProperty("--screen-h", open ? `${viewport.height}px` : "100dvh");
      page.style.setProperty("--screen-top", open ? `${viewport.offsetTop}px` : "0px");
    };

    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);

    return function stopFollowing() {
      viewport.removeEventListener("resize", fit);
      viewport.removeEventListener("scroll", fit);
      page.removeAttribute("data-keyboard");
      page.style.removeProperty("--screen-h");
      page.style.removeProperty("--screen-top");
    };
  }, []);
}
