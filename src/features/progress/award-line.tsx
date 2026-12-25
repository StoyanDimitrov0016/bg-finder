import { useLang } from "~/lib/lang-context";
import { useProgress } from "~/progress/progress-store";
import { BADGE_ICONS } from "./badge-row";

/** What the finished game brought: experience, a new level, and any badges. */
export function AwardLine() {
  const { award } = useProgress();
  const { t } = useLang();
  if (!award || award.xp === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
      <span className="text-success font-semibold tabular-nums">+{award.xp} XP</span>
      {award.newLevel !== null && (
        <span className="bg-good/15 text-success rounded-full px-2.5 py-0.5 font-semibold">
          {t("newLevel", { level: award.newLevel })}
        </span>
      )}
      {award.badges.map((badge) => {
        const Icon = BADGE_ICONS[badge];
        return (
          <span
            key={badge}
            title={t(`badge.${badge}.how`)}
            className="bg-fair/12 text-warning flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium"
          >
            <Icon className="size-3.5" />
            {t(`badge.${badge}.name`)}
          </span>
        );
      })}
    </div>
  );
}
