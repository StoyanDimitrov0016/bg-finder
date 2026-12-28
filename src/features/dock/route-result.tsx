import { motion } from "motion/react";
import { ArrowRight, Waypoints } from "lucide-react";
import { Fragment } from "react";
import { placeName } from "~/data/places";
import type { Route } from "~/game/state";
import type { MessageKey } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import { RunTime } from "./run-time";

interface RouteResultProps {
  route: Route;
  title: MessageKey | null;
  elapsedMs: number;
}

/** A finished route: how many guesses it took against the shortest way, which is spelled out. */
export function RouteResult({ route, title, elapsedMs }: RouteResultProps) {
  const { lang, t } = useLang();
  const shortest = route.path.length - 2;
  const names = route.path.map((id) => placeName(id, lang) || id);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {title && (
        <div className="text-muted-foreground text-sm font-medium tracking-wider uppercase">
          {t(title)}
        </div>
      )}
      <motion.div
        className="text-foreground flex items-baseline gap-2 text-5xl font-bold tabular-nums"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 16 }}
      >
        {route.guesses.length}
        <span className="text-muted-foreground text-base font-medium">
          {t("guessWord", { count: route.guesses.length })}, {t("shortest", { count: shortest })}
        </span>
      </motion.div>
      <RunTime ms={elapsedMs} />

      <div className="text-foreground/85 flex flex-wrap items-center justify-center gap-1 text-sm">
        <span title={t("shortestWay")} className="text-muted-foreground mr-1">
          <Waypoints className="size-4" />
          <span className="sr-only">{t("shortestWay")}</span>
        </span>
        {names.map((name, i) => (
          <Fragment key={route.path[i]}>
            {i > 0 && <ArrowRight className="text-muted-foreground size-3.5" />}
            <span>{name}</span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
