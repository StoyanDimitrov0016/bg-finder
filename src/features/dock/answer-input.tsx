import { useAnimate } from "motion/react";
import { CornerDownLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface AnswerInputProps {
  placeholder: string;
  disabled: boolean;
  /** Changes whenever the last answer was wrong, to shake the field. */
  shake: number;
  onSubmit: (text: string) => boolean;
}

export function AnswerInput({ placeholder, disabled, shake, onSubmit }: AnswerInputProps) {
  const [text, setText] = useState("");
  const [scope, animate] = useAnimate<HTMLFormElement>();
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(
    function shakeAfterWrongAnswer() {
      if (shake && scope.current) {
        void animate(scope.current, { x: [0, -9, 8, -5, 4, 0] }, { duration: 0.4 });
      }
    },
    [shake, animate, scope],
  );

  // Typing continues right after a revealed answer moves on.
  useEffect(
    function focusWhenEnabled() {
      if (!disabled) {
        inputRef.current?.focus();
      }
    },
    [disabled],
  );

  return (
    <form
      ref={scope}
      className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/60 p-1.5 pl-4 shadow-inner transition focus-within:border-emerald-400/50"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) {
          return;
        }

        if (onSubmit(text)) {
          setText("");
        } else {
          inputRef.current?.select();
        }
      }}
    >
      <input
        ref={inputRef}
        value={text}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        className="min-w-0 flex-1 bg-transparent py-2 text-lg text-white outline-none placeholder:text-slate-500 disabled:opacity-50"
      />
      <button
        type="submit"
        aria-label="Enter"
        className="btn-primary grid size-10 shrink-0 place-items-center"
      >
        <CornerDownLeft className="size-4" />
      </button>
    </form>
  );
}
