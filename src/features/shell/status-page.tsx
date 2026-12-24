import type { ReactNode } from "react";
import { Brand, HEADER_ROW, LangSwitch } from "./brand";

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
    <main className="bg-ink relative grid h-dvh grid-cols-[minmax(0,1fr)] content-center justify-items-center px-4 text-slate-100">
      <header className="absolute inset-x-0 top-0">
        <div className={HEADER_ROW}>
          <Brand />
          <LangSwitch />
        </div>
      </header>

      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-white/10 bg-slate-900/70 p-6 text-center shadow-2xl shadow-black/50">
        {icon}
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{title}</h2>
          {hint && <p className="text-sm text-slate-400">{hint}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}
