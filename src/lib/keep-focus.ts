import type { MouseEvent } from "react";

/**
 * For `onMouseDown` around a game's buttons: a tap on one leaves the focus in the answer field.
 * A phone closes its keyboard when the field loses focus, and only a tap can open it again.
 */
export function keepFocus(event: MouseEvent) {
  if (!(event.target instanceof HTMLInputElement)) {
    event.preventDefault();
  }
}
