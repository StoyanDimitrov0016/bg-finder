import { cn } from "cn";
import { type ComponentProps, createContext, use, useMemo } from "react";

/*
 * Plain buttons with `aria-pressed`. Base UI's toggles keep a register of every item for the
 * arrow keys, which took a tenth of a second of a slow phone's start; Tab reaches these as well.
 */

const ITEM =
  "outline-none transition select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40";

interface Choice {
  value: string | null;
  choose(value: string | null): void;
}

const ChoiceContext = createContext<Choice>({ value: null, choose() {} });

interface ToggleGroupProps<T extends string> extends Omit<ComponentProps<"fieldset">, "onChange"> {
  /** What the group chooses, for screen readers. */
  label: string;
  value: T | null;
  /** Null when the chosen one was pressed again. */
  onChange: (value: T | null) => void;
}

/** Options of which one is chosen. */
export function ToggleGroup<T extends string>({
  label,
  value,
  onChange,
  className = "",
  ...props
}: ToggleGroupProps<T>) {
  const choice = useMemo(() => ({ value, choose: onChange }), [value, onChange]);

  return (
    <ChoiceContext value={choice}>
      <fieldset
        data-slot="toggle-group"
        aria-label={label}
        className={cn("flex min-w-0", className)}
        {...props}
      />
    </ChoiceContext>
  );
}

interface ToggleGroupItemProps extends Omit<ToggleProps, "pressed" | "onPressedChange"> {
  value: string;
}

export function ToggleGroupItem({ value, ...props }: ToggleGroupItemProps) {
  const choice = use(ChoiceContext);

  return (
    <Toggle
      data-slot="toggle-group-item"
      pressed={choice.value === value}
      onPressedChange={(pressed) => choice.choose(pressed ? value : null)}
      {...props}
    />
  );
}

interface ToggleProps extends ComponentProps<"button"> {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
}

/** A switch on its own: on or off, whatever the ones beside it are. */
export function Toggle({ pressed, onPressedChange, className = "", ...props }: ToggleProps) {
  return (
    <button
      type="button"
      data-slot="toggle"
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={cn(ITEM, className)}
      {...props}
    />
  );
}
