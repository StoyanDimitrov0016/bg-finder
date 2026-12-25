import { useAnimate } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * The answer field: its text, its focus, and how it reacts to an answer. `locked` while an answer
 * is shown.
 */
export function useAnswerField(locked: boolean) {
  const [text, setText] = useState("");
  const [formRef, animate] = useAnimate<HTMLFormElement>();
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Ready to type from the start, and again after a click on the map.
  useEffect(
    function focusForQuestion() {
      if (!locked) {
        inputRef.current?.focus();
      }
    },
    [locked],
  );

  function clear() {
    setText("");
  }

  /** Marks the text, so typing replaces it. */
  function select() {
    inputRef.current?.select();
  }

  function shake() {
    if (formRef.current) {
      void animate(formRef.current, { x: [0, -9, 8, -5, 4, 0] }, { duration: 0.4 });
    }
  }

  return { text, setText, formRef, inputRef, clear, select, shake };
}
