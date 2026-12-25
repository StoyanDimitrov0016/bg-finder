import { type ReactNode, Suspense, useState } from "react";

interface OnceOpenedProps {
  open: boolean;
  children: ReactNode;
}

/**
 * Holds a sheet whose code loads when it's first opened, and keeps it from then on, so it can
 * slide away when it closes.
 */
export function OnceOpened({ open, children }: OnceOpenedProps) {
  const [opened, setOpened] = useState(open);
  if (open && !opened) {
    setOpened(true);
  }

  return opened && <Suspense>{children}</Suspense>;
}
