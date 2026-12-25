import type { ReactNode } from "react";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

interface IconOption<T extends string> {
  value: T;
  /** For screen readers and as a tooltip; the icon says it to everyone else. */
  label: string;
  icon: ReactNode;
}

interface IconSwitchProps<T extends string> {
  label: string;
  value: T;
  options: [IconOption<T>, IconOption<T>];
  onChange: (value: T) => void;
}

/**
 * One of two, as icons side by side. A narrow phone shows only the current one, and pressing it
 * changes to the other. The frame is the caller's: icons that belong together share one.
 */
export function IconSwitch<T extends string>({
  label,
  value,
  options,
  onChange,
}: IconSwitchProps<T>) {
  const [first, second] = options;
  const other = first.value === value ? second : first;

  return (
    <ToggleGroup
      label={label}
      value={value}
      // Whichever is pressed, there is only one other to change to.
      onChange={() => onChange(other.value)}
      className="flex"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          aria-label={option.label}
          title={option.label}
          className="tap-area text-muted-foreground hover:text-foreground sm:aria-pressed:bg-selected aria-pressed:text-foreground grid size-8 place-items-center rounded-full opacity-60 hover:opacity-100 aria-pressed:opacity-100 max-sm:not-aria-pressed:hidden [&>svg]:size-5"
        >
          {option.icon}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
