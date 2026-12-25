import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { cn } from "cn";

const ITEM =
  "outline-none transition select-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40";

interface ToggleGroupProps<T extends string> extends Omit<
  ToggleGroupPrimitive.Props<T>,
  "value" | "onValueChange" | "onChange" | "multiple"
> {
  /** What the group chooses, for screen readers. */
  label: string;
  value: T | null;
  /** Null when the chosen one was pressed again. */
  onChange: (value: T | null) => void;
  className?: string;
}

/** Options of which one is chosen. The arrow keys move between them, as in any toolbar. */
export function ToggleGroup<T extends string>({
  label,
  value,
  onChange,
  className = "",
  ...props
}: ToggleGroupProps<T>) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      aria-label={label}
      value={value === null ? [] : [value]}
      onValueChange={(pressed) => onChange(pressed[0] ?? null)}
      className={cn("flex min-w-0", className)}
      {...props}
    />
  );
}

interface ToggleGroupItemProps<T extends string> extends TogglePrimitive.Props<T> {
  className?: string;
}

export function ToggleGroupItem<T extends string>({
  className = "",
  ...props
}: ToggleGroupItemProps<T>) {
  return (
    <TogglePrimitive data-slot="toggle-group-item" className={cn(ITEM, className)} {...props} />
  );
}

/** A switch on its own: on or off, whatever the ones beside it are. */
export function Toggle({ className = "", ...props }: ToggleGroupItemProps<string>) {
  return <TogglePrimitive data-slot="toggle" className={cn(ITEM, className)} {...props} />;
}
