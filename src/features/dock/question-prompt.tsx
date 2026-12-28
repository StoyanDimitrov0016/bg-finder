import { ArrowRight, MousePointerClick } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { plateFor } from "~/data/plates";
import { placeById, placeName } from "~/data/places";
import { roadById } from "~/data/transport";
import { currentTarget } from "~/game/engine";
import { useGame } from "~/game/game-context";
import { questionTitleKey } from "~/game/prompts";
import { useLang } from "~/lib/lang-context";
import { LicensePlate } from "~/features/plates/license-plate";
import { RoadSign } from "./road-sign";

/**
 * What the round asks: a name, a plate, or a route's two ends. The map and the answer field show
 * the rest, so the question itself is in words only for screen readers.
 */
export function QuestionPrompt() {
  const state = useGame();
  const { lang, t } = useLang();
  const { mode, level } = state.settings;
  const targetId = currentTarget(state);
  const target = placeById(targetId);

  if (state.route) {
    const { start, end } = state.route;
    return (
      <div className="text-foreground/85 flex flex-wrap items-center justify-center gap-x-2 text-lg">
        <span className="sr-only">{t("routeFrom")}</span>
        <span className="text-foreground flex items-center gap-1.5 font-semibold">
          <span className="bg-route-start size-2.5 rounded-full" />
          {placeName(start, lang)}
        </span>
        <ArrowRight aria-hidden="true" className="text-muted-foreground size-4" />
        <span className="sr-only">{t("routeTo")}</span>
        <span className="text-foreground flex items-center gap-1.5 font-semibold">
          <span className="bg-route-end size-2.5 rounded-full" />
          {placeName(end, lang)}
        </span>
      </div>
    );
  }

  if (level === "cities" && mode === "all") {
    return (
      <div className="text-foreground text-center text-lg font-semibold">
        {t("citiesOver", { count: state.settings.minPopulation })}
      </div>
    );
  }

  if (level === "cities") {
    if (!targetId) {
      return null;
    }

    const titles = {
      find: t("cityFindPrompt"),
      name: t("cityNamePrompt"),
      both: t("cityBothPrompt"),
    };
    const title = mode === "find" || mode === "name" || mode === "both" ? titles[mode] : "";
    return (
      <div
        className={
          mode === "both" ? "text-foreground text-center text-lg font-semibold" : "sr-only"
        }
      >
        {title}
      </div>
    );
  }

  if (!target) {
    return null;
  }

  const road = roadById(target.id);
  let question: ReactNode = null;
  if (level === "plates") {
    question = (
      <LicensePlate
        plate={plateFor(target.id, state.seed + state.index)}
        hideCode={mode === "name"}
        className="mx-auto h-12 w-auto drop-shadow-lg @md:h-14"
      />
    );
  } else if (road && mode === "name") {
    question = (
      <div className="text-xl font-semibold">
        <RoadSign road={road} hideNumber />
      </div>
    );
  } else if (mode === "find") {
    question = (
      <div className="text-foreground flex items-center justify-center gap-2.5 text-2xl font-semibold @md:text-3xl">
        <MousePointerClick className="text-success size-5 shrink-0" />
        {road && <RoadSign road={road} hideNumber={false} />}
        {/* A motorway has a name beside its number; the other roads are only a number. */}
        {(!road || road.kind === "motorway") && (
          <span className="truncate">{placeName(target.id, lang).replace(/^A\d /u, "")}</span>
        )}
      </div>
    );
  }
  const title = t(questionTitleKey(state.settings));

  return (
    <div>
      <div className="sr-only">{title}</div>
      <AnimatePresence mode="popLayout" initial={false}>
        {question && (
          <motion.div
            key={`${target.id}-${state.index}`}
            initial={{ opacity: 0, y: 14, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -14, filter: "blur(4px)" }}
            transition={{ duration: 0.28 }}
            className="text-center"
          >
            {question}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
