import { cn } from "cn";
import { motion } from "motion/react";
import { useId } from "react";
import { ToggleGroup, ToggleGroupItem } from "./toggle-group";

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Small text after the label, such as a count. */
  detail?: string;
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
 * dock), a narrow one tightens its padding and drops the counts.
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
      className={cn("bg-foreground/6", small ? "rounded-lg p-0.5" : "rounded-xl p-1")}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className={cn(
            "tap-area min-w-8 flex-auto px-2 font-medium whitespace-nowrap text-muted-foreground hover:text-foreground aria-pressed:text-foreground @max-md:px-1",
            small
              ? "rounded-md py-1 text-xs @md:px-2"
              : "rounded-lg py-1.5 text-sm @max-md:text-[13px] @md:px-3",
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
          <span className="relative block truncate">
            {option.label}
            {option.detail && (
              <span className="text-muted-foreground ml-1.5 text-xs tabular-nums @max-md:hidden">
                {option.detail}
              </span>
            )}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
