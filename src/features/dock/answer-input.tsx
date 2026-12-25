import { CornerDownLeft } from "lucide-react";
import type { Ref } from "react";

interface AnswerInputProps {
  formRef: Ref<HTMLFormElement>;
  inputRef: Ref<HTMLInputElement>;
  text: string;
  onChange: (text: string) => void;
  placeholder: string;
  /**
   * The answer is being shown: nothing can be sent until the next question. The field isn't
   * `disabled`, which would take its focus and close a phone's keyboard.
   */
  locked: boolean;
  onSubmit: () => void;
}

export function AnswerInput({
  formRef,
  inputRef,
  text,
  onChange,
  placeholder,
  locked,
  onSubmit,
}: AnswerInputProps) {
  return (
    <form
      ref={formRef}
      className="border-border bg-field focus-within:border-good/50 flex items-center gap-2 rounded-2xl border p-1.5 pl-4 shadow-inner transition"
      onSubmit={(event) => {
        event.preventDefault();
        if (!locked && text.trim()) {
          onSubmit();
        }
      }}
    >
      <input
        ref={inputRef}
        data-locked={locked ? "" : null}
        value={text}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        className="text-foreground placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent py-2 text-lg transition-opacity outline-none data-locked:opacity-50"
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
