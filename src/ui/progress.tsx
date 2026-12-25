import { Progress as ProgressPrimitive } from "@base-ui/react/progress";
import { cn } from "cn";

interface ProgressProps {
  /** From 0 to 100. */
  value: number;
  label: string;
  className?: string;
}

export function Progress({ value, label, className = "" }: ProgressProps) {
  return (
    <ProgressPrimitive.Root value={value} aria-label={label} className="min-w-0 flex-1">
      <ProgressPrimitive.Track
        className={cn("h-2 overflow-hidden rounded-full bg-foreground/10", className)}
      >
        <ProgressPrimitive.Indicator className="bg-good h-full transition-[width] duration-500 ease-out" />
      </ProgressPrimitive.Track>
    </ProgressPrimitive.Root>
  );
}
