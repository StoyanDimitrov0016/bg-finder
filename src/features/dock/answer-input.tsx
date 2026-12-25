import { CornerDownLeft } from "lucide-react";
import type { Ref } from "react";
import { Button } from "~/ui/button";
import { InputGroup, InputGroupInput } from "~/ui/input-group";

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
      onSubmit={(event) => {
        event.preventDefault();
        if (!locked && text.trim()) {
          onSubmit();
        }
      }}
    >
      <InputGroup className="pl-4 shadow-inner">
        <InputGroupInput
          ref={inputRef}
          data-locked={locked ? "" : null}
          value={text}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          enterKeyHint="go"
          className="py-2 transition-opacity data-locked:opacity-50"
        />
        <Button type="submit" aria-label="Enter" size="icon">
          <CornerDownLeft />
        </Button>
      </InputGroup>
    </form>
  );
}
