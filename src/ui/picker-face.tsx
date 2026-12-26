import { ChevronsUpDown } from "lucide-react";
import type { ReactNode } from "react";

export interface PickerOption {
  id: string;
  name: string;
  /** A quieter line under the name. */
  hint?: string;
  /** Before the name: an icon, a number, a colour. */
  lead?: ReactNode;
}

interface PickerGroup {
  id: string;
  label?: string;
  /** Short names next to each other, instead of one under another. */
  inRow?: boolean;
  options: PickerOption[];
}

export interface PickerProps {
  /** What it chooses, for screen readers. */
  label: string;
  icon: ReactNode;
  /** What is chosen, as the closed button says it. */
  children: ReactNode;
  groups: PickerGroup[];
  chosen: string[];
  /** Any number can be on, and the list stays open meanwhile. Otherwise it's one in each group. */
  multiple?: boolean;
  /** The option pressed, whether that turns it on or off. */
  onPick: (id: string) => void;
  className?: string;
}

/** The look of a picker's button, before and after its list has loaded. */
export const PICKER_BUTTON =
  "group border-border bg-foreground/3 hover:bg-foreground/7 data-popup-open:bg-foreground/7 focus-visible:ring-ring/50 flex h-11 min-w-0 items-center gap-2 rounded-xl border px-3 text-left text-sm font-medium @max-sm:gap-1.5 @max-sm:px-2.5 @max-xs:px-2 @max-xs:text-[13px] transition outline-none select-none focus-visible:ring-3 [&>svg]:shrink-0";

/** What the button says. Its value is a size container, so what is in it can fit itself. */
export function PickerFace({ icon, children }: Pick<PickerProps, "icon" | "children">) {
  return (
    <>
      <span className="text-success @max-xs:hidden [&>svg]:size-4.5">{icon}</span>
      <span className="@container/value flex min-w-0 flex-1 items-center gap-2">{children}</span>
      <ChevronsUpDown className="text-muted-foreground size-3.5" />
    </>
  );
}
