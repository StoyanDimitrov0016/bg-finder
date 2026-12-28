import { cn } from "cn";
import { motion } from "motion/react";
import { useId } from "react";
import { SMALL_SEGMENT, SMALL_TRAY } from "./segment-styles";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** A tooltip, for a choice that takes a sentence. */
  hint?: string;
}

interface SegmentedProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  label: string;
  /** "sm" fits a row of small options beside other controls. */
  size?: "md" | "sm";
}

/**
 * A row of mutually exclusive choices with a sliding highlight. Inside a size container (the
 * dock), a narrow one tightens its padding.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  size = "md",
}: SegmentedProps<T>) {
  const layoutId = useId();
  const small = size === "sm";

  return (
    <ToggleGroup
      label={label}
      value={value}
      // One is always chosen: pressing it again changes nothing.
      onChange={(next) => next !== null && onChange(next)}
      className={small ? SMALL_TRAY : "bg-foreground/6 rounded-xl p-1"}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          title={option.hint}
          className={cn(
            "min-w-8 flex-auto whitespace-nowrap text-muted-foreground hover:text-foreground aria-pressed:text-foreground",
            small
              ? SMALL_SEGMENT
              : "tap-area rounded-lg px-1 py-1.5 text-sm font-medium @max-md:text-[13px] @md:px-3",
          )}
        >
          {option.value === value && (
            <motion.span
              layoutId={layoutId}
              className={cn(
                "absolute inset-0 bg-selected shadow-sm",
                small ? "rounded-md" : "rounded-lg",
              )}
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
            />
          )}
          <span className="relative block truncate">{option.label}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
