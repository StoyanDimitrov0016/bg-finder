import { useLang } from "~/lib/lang-context";
import { useProgress } from "~/progress/progress-store";
import { BADGE_ICONS } from "./badge-row";
import { BADGE_TEXT } from "./badge-text";

/** What the finished game brought: experience, a new level, and any badges. */
export function AwardLine() {
  const { award } = useProgress();
  const { lang, t } = useLang();
  if (!award || award.xp === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
      <span className="font-semibold text-emerald-300 tabular-nums">+{award.xp} XP</span>
      {award.newLevel !== null && (
        <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 font-semibold text-emerald-200">
          {t.newLevel} {award.newLevel}
        </span>
      )}
      {award.badges.map((badge) => {
        const Icon = BADGE_ICONS[badge];
        const { name, how } = BADGE_TEXT[lang][badge];
        return (
          <span
            key={badge}
            title={how}
            className="flex items-center gap-1.5 rounded-full bg-amber-300/12 px-2.5 py-0.5 font-medium text-amber-200"
          >
            <Icon className="size-3.5" />
            {name}
          </span>
        );
      })}
    </div>
  );
}
