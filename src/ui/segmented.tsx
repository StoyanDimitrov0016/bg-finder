import { motion } from "motion/react";
import { useId } from "react";

interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
  /** Small text after the label, such as a count. */
  detail?: string;
}

interface SegmentedProps<T extends string | number> {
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
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  size = "md",
}: SegmentedProps<T>) {
  const layoutId = useId();

  return (
    <fieldset
      className="group/seg flex min-w-0 rounded-xl bg-foreground/6 p-1 data-sm:rounded-lg data-sm:p-0.5"
      data-sm={size === "sm" ? "" : null}
    >
      <legend className="sr-only">{label}</legend>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className="tap-area min-w-8 flex-auto rounded-lg px-2 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors group-data-sm/seg:rounded-md group-data-sm/seg:py-1 group-data-sm/seg:text-xs hover:text-foreground aria-pressed:text-foreground @max-md:px-1 @max-md:text-[13px] @md:px-3 @md:group-data-sm/seg:px-2"
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-lg bg-selected shadow-sm group-data-sm/seg:rounded-md"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative block truncate">
              {option.label}
              {option.detail && (
                <span className="ml-1.5 text-xs text-muted-foreground tabular-nums @max-md:hidden">
                  {option.detail}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </fieldset>
  );
}
