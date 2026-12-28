import { cn } from "cn";
import { SMALL_SEGMENT, SMALL_TRAY } from "~/ui/segment-styles";
import { Toggle } from "~/ui/toggle-group";

interface SwitchTrayProps<T extends string> {
  label: string;
  /** A colour stands before the name of a thing the map draws in it; a hint says what a number is. */
  options: Array<{ value: T; label: string; color?: string; hint?: string }>;
  /** None chosen plays them all, so all show as on. */
  chosen: T[];
  onToggle: (value: T) => void;
}

/** A row of switches: the first pressed is played alone, more add to it. */
export function SwitchTray<T extends string>({
  label,
  options,
  chosen,
  onToggle,
}: SwitchTrayProps<T>) {
  return (
    <fieldset aria-label={label} className={cn("flex min-w-0 gap-0.5", SMALL_TRAY)}>
      {options.map((option) => (
        <Toggle
          key={option.value}
          pressed={chosen.length === 0 || chosen.includes(option.value)}
          onPressedChange={() => onToggle(option.value)}
          title={option.hint}
          aria-description={option.hint}
          className={cn(
            "group flex min-w-0 items-center gap-1.5 text-muted-foreground hover:text-foreground aria-pressed:bg-selected aria-pressed:text-foreground aria-pressed:shadow-sm",
            SMALL_SEGMENT,
          )}
        >
          {option.color && (
            <span
              className="h-1 w-2 rounded-full opacity-50 group-aria-pressed:opacity-100 @md:w-3"
              style={{ backgroundColor: option.color }}
            />
          )}
          <span className="truncate">{option.label}</span>
        </Toggle>
      ))}
    </fieldset>
  );
}
