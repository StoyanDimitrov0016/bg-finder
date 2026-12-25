import { cn } from "cn";
import { LoaderCircle } from "lucide-react";

interface SpinnerProps {
  className?: string;
}

/** Turns while something is awaited; the text beside it says what. */
export function Spinner({ className = "" }: SpinnerProps) {
  return <LoaderCircle aria-hidden="true" className={cn("size-4 animate-spin", className)} />;
}
