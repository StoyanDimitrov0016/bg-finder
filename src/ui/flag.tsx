import { cn } from "cn";
import type { Lang } from "~/lib/i18n";

interface FlagProps {
  lang: Lang;
  className?: string;
}

/** A language's flag as a small disc. Drawn here, because Windows has no flag emoji. */
export function Flag({ lang, className = "" }: FlagProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("ring-foreground/20 size-5 overflow-hidden rounded-full ring-1", className)}
    >
      {lang === "bg" ? <Bulgaria /> : <UnitedKingdom />}
    </svg>
  );
}

function Bulgaria() {
  return (
    <>
      <path fill="#fff" d="M0 0h24v8H0z" />
      <path fill="#00966e" d="M0 8h24v8H0z" />
      <path fill="#d62612" d="M0 16h24v8H0z" />
    </>
  );
}

function UnitedKingdom() {
  return (
    <>
      <path fill="#012169" d="M0 0h24v24H0z" />
      <path stroke="#fff" strokeWidth="5" d="m0 0 24 24M24 0 0 24" />
      <path stroke="#c8102e" strokeWidth="2" d="m0 0 24 24M24 0 0 24" />
      <path stroke="#fff" strokeWidth="8" d="M12 0v24M0 12h24" />
      <path stroke="#c8102e" strokeWidth="4.5" d="M12 0v24M0 12h24" />
    </>
  );
}
