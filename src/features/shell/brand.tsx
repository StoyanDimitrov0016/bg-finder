import { useLangOrSaved } from "~/lib/lang-context";
import { LogoMark } from "~/ui/logo-mark";

interface BrandProps {
  /** While a game is on, a phone shows only the pin, so the score has room. */
  compact?: boolean;
}

/** The logo and the name, at the header's left. */
export function Brand({ compact = false }: BrandProps) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2.5">
      <LogoMark className="size-8 shrink-0 drop-shadow-[0_2px_6px_rgb(0_0_0/0.5)]" />
      <h1
        className="truncate text-base font-bold tracking-tight text-white data-compact:max-sm:hidden"
        data-compact={compact ? "" : null}
      >
        <span className="text-emerald-300">BG</span> Finder
      </h1>
    </div>
  );
}

/** The language switch, at the header's right. */
export function LangSwitch() {
  const { lang, setLang } = useLangOrSaved();
  return (
    <div className="flex flex-1 justify-end">
      <div className="glass flex rounded-full p-0.5 text-xs font-semibold">
        {(["bg", "en"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={lang === option}
            onClick={() => setLang(option)}
            className="rounded-full px-2.5 py-1 text-slate-400 uppercase transition hover:text-white aria-pressed:bg-white/12 aria-pressed:text-white"
          >
            {option === "bg" ? "БГ" : "EN"}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The header's frame: a strip that fades into the map below. */
export const HEADER_ROW =
  "flex h-14 items-center gap-3 bg-linear-to-b from-ink via-ink/80 to-transparent px-4";
