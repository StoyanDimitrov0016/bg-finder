import { Link } from "@tanstack/react-router";
import { useLangOrSaved } from "~/lib/lang-context";
import { LogoMark } from "~/ui/logo-mark";

interface BrandProps {
  /** A phone shows only the pin, so the header's middle has room. */
  compact?: boolean;
  /** On the menu's own page, where the link leads nowhere new: opens the menu. */
  onHome?: (() => void) | null;
}

/** The logo and the name, at the header's left: the way home from anywhere. */
export function Brand({ compact = false, onHome = null }: BrandProps) {
  const { t } = useLangOrSaved();

  return (
    <div className="flex min-w-0 flex-1">
      <Link
        to="/"
        search={onHome ? true : {}}
        onClick={(event) => {
          // With one of these held, the link opens elsewhere and this page stays as it is.
          if (onHome && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
            event.preventDefault();
            onHome();
          }
        }}
        aria-label={`BG Finder, ${t("home")}`}
        className="flex min-w-0 items-center gap-2.5 rounded-xl py-1.5 pr-2"
      >
        <LogoMark className="size-8 shrink-0 drop-shadow-[0_2px_6px_rgb(0_0_0/0.5)]" />
        <h1
          className="text-foreground truncate text-base font-bold tracking-tight data-compact:max-sm:hidden"
          data-compact={compact ? "" : null}
        >
          <span className="text-success">BG</span> Finder
        </h1>
      </Link>
    </div>
  );
}

/** The header's frame: a strip that fades into the map below. */
export const HEADER_ROW =
  "flex h-14 items-center gap-1.5 bg-linear-to-b from-background via-background/80 to-transparent px-3 sm:gap-3 sm:px-4";
