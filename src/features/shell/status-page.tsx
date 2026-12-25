import type { ReactNode } from "react";
import { Brand, HEADER_ROW } from "./brand";
import { HeaderSwitches } from "./header-switches";

interface StatusPageProps {
  icon: ReactNode;
  title: string;
  /** Only what the title and the buttons don't say. */
  hint?: string | null;
  /** Below the text: details and the ways out. */
  children: ReactNode;
}

/**
 * A page with the app's header and one centred card, for when there is no game to show: an
 * error or an unknown address.
 */
export function StatusPage({ icon, title, hint = null, children }: StatusPageProps) {
  return (
    <main className="bg-background text-foreground relative grid h-dvh grid-cols-[minmax(0,1fr)] content-center justify-items-center px-4">
      <header className="absolute inset-x-0 top-0">
        <div className={HEADER_ROW}>
          <Brand />
          <HeaderSwitches />
        </div>
      </header>

      <div className="border-border bg-card/70 shadow-shade flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border p-6 text-center shadow-2xl">
        {icon}
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{title}</h2>
          {hint && <p className="text-muted-foreground text-sm">{hint}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}
