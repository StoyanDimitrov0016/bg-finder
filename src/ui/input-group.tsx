import { cn } from "cn";
import type { ComponentProps } from "react";

/** A text field with something beside it in the same frame: a button, an avatar. */
export function InputGroup({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group"
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-2xl border border-input bg-field p-1.5 transition focus-within:border-ring",
        className,
      )}
      {...props}
    />
  );
}

/** The field itself. A plain input: the frame around it shows the focus. */
export function InputGroupInput({ className = "", ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input-group-control"
      autoComplete="off"
      autoCorrect="off"
      spellCheck={false}
      className={cn(
        "min-w-0 flex-1 bg-transparent py-1.5 text-lg text-foreground outline-none placeholder:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}
