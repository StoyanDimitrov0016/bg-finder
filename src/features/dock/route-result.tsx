import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Fragment } from "react";
import { placeName } from "~/data/places";
import type { Route } from "~/game/state";
import type { Strings } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";

interface RouteResultProps {
  route: Route;
  title: keyof Strings | null;
}

/** A finished route: how many guesses it took against the shortest way, which is spelled out. */
export function RouteResult({ route, title }: RouteResultProps) {
  const { lang, t } = useLang();
  const shortest = route.path.length - 2;
  const names = route.path.map((id) => placeName(id, lang) || id);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {title && (
        <div className="text-sm font-medium tracking-wider text-slate-400 uppercase">
          {t[title]}
        </div>
      )}
      <motion.div
        className="flex items-baseline gap-2 text-5xl font-bold text-white tabular-nums"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 16 }}
      >
        {route.guesses.length}
        <span className="text-base font-medium text-slate-400">
          {route.guesses.length === 1 ? t.guess : t.guesses}, {t.shortest} {shortest}
        </span>
      </motion.div>

      <div className="flex flex-col gap-1.5">
        <div className="text-xs text-slate-500">{t.shortestWay}</div>
        <div className="flex flex-wrap items-center justify-center gap-1 text-sm text-slate-200">
          {names.map((name, i) => (
            <Fragment key={route.path[i]}>
              {i > 0 && <ArrowRight className="size-3.5 text-slate-500" />}
              <span className="rounded-full bg-white/6 px-2 py-0.5">{name}</span>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
