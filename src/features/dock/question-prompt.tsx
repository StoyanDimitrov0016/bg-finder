import { AnimatePresence, motion } from "motion/react";
import { plateFor } from "~/data/plates";
import { placeById, placeName } from "~/data/places";
import { currentTarget } from "~/game/engine";
import { useGame } from "~/game/game-context";
import { questionTitleKey } from "~/game/prompts";
import { useLang } from "~/lib/lang-context";
import { LicensePlate } from "~/features/plates/license-plate";

const caption = "text-center text-xs font-medium tracking-wider text-slate-400 uppercase";

/** What the round asks: a name, a plate, or a route's two ends. */
export function QuestionPrompt() {
  const state = useGame();
  const { lang, t } = useLang();
  const { mode, level } = state.settings;
  const targetId = currentTarget(state);
  const target = placeById(targetId);

  if (state.route) {
    const { start, end } = state.route;
    return (
      <div className="flex flex-wrap items-center justify-center gap-x-2 text-lg text-slate-300">
        {t.routeFrom}
        <span className="flex items-center gap-1.5 font-semibold text-white">
          <span className="bg-route-start size-2.5 rounded-full" />
          {placeName(start, lang)}
        </span>
        {t.routeTo}
        <span className="flex items-center gap-1.5 font-semibold text-white">
          <span className="bg-route-end size-2.5 rounded-full" />
          {placeName(end, lang)}
        </span>
      </div>
    );
  }

  if (level === "cities" && mode === "all") {
    const count = state.settings.minPopulation.toLocaleString(lang === "bg" ? "bg-BG" : "en-GB");
    return (
      <div className="flex flex-col items-center gap-0.5 text-center">
        <div className="text-lg font-semibold text-white">{t.cityAllPrompt}</div>
        <div className="text-xs text-slate-400">
          {t.cityAllDetail} {count}
        </div>
      </div>
    );
  }

  if (level === "cities") {
    if (!targetId) {
      return null;
    }

    const titles = { find: t.cityFindPrompt, name: t.cityNamePrompt, both: t.cityBothPrompt };
    const title = mode === "find" || mode === "name" || mode === "both" ? titles[mode] : "";
    return (
      <div className="flex flex-col items-center gap-0.5 text-center">
        <div className="text-lg font-semibold text-white">{title}</div>
        {mode !== "name" && <div className="text-xs text-slate-400">{t.cityFindAction}</div>}
      </div>
    );
  }

  if (!target) {
    return null;
  }

  const question =
    level === "plates" ? (
      <LicensePlate
        plate={plateFor(target.id, state.seed + state.index)}
        hideCode={mode === "name"}
        className="mx-auto h-12 w-auto drop-shadow-lg @md:h-14"
      />
    ) : (
      mode === "find" && (
        <div className="truncate text-2xl font-semibold text-white @md:text-3xl">
          {placeName(target.id, lang)}
        </div>
      )
    );
  const title = t[questionTitleKey(state.settings)];

  return (
    <div className="flex flex-col gap-1.5">
      <div className={caption}>{title}</div>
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
