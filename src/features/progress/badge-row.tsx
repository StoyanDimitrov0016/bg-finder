import {
  Award,
  BookOpen,
  CalendarCheck,
  CalendarHeart,
  Car,
  Crosshair,
  Flag,
  Hash,
  Landmark,
  type LucideIcon,
  Route,
  TrainFront,
  Trophy,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { useLang } from "~/lib/lang-context";
import { BADGES, type Badge } from "~/progress/badges";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

export const BADGE_ICONS: Record<Badge, LucideIcon> = {
  firstGame: Flag,
  shortest: Route,
  bullseye: Crosshair,
  platesPerfect: Car,
  provincesAll: Landmark,
  metroAll: TrainFront,
  provincesFast: Zap,
  week: CalendarCheck,
  level10: Award,
  municipalities100: Hash,
  month: CalendarHeart,
  municipalitiesAll: BookOpen,
};

interface BadgeRowProps {
  /** Each badge won, with when. */
  won: Record<string, number>;
}

/** Every badge, the won ones lit; pressing one says what it takes. */
export function BadgeRow({ won }: BadgeRowProps) {
  const { t } = useLang();
  const [open, setOpen] = useState<Badge | null>(null);
  const wonCount = BADGES.filter((badge) => won[badge]).length;

  return (
    <div className="flex flex-col gap-1.5">
      <ToggleGroup
        label={t("badges")}
        value={open}
        onChange={setOpen}
        className="grid grid-cols-6 gap-1 @md:grid-cols-12"
      >
        {BADGES.map((badge) => {
          const Icon = BADGE_ICONS[badge];
          return (
            <ToggleGroupItem
              key={badge}
              value={badge}
              aria-label={t(`badge.${badge}.name`)}
              data-won={won[badge] ? "" : null}
              className="short:h-7 text-muted-foreground/60 hover:bg-foreground/8 aria-pressed:bg-foreground/10 data-won:text-warning grid h-9 place-items-center rounded-lg"
            >
              <Icon className="size-5" />
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
      <p className="short:min-h-4 short:truncate text-muted-foreground min-h-8 text-center text-xs text-balance">
        {open ? (
          <>
            <span className="text-foreground/85 font-semibold">{t(`badge.${open}.name`)}</span>:{" "}
            {t(`badge.${open}.how`)}
          </>
        ) : (
          <span title={t("badges")} className="inline-flex items-center gap-1.5 tabular-nums">
            <Trophy aria-label={t("badges")} className="size-3.5" />
            {wonCount}/{BADGES.length}
          </span>
        )}
      </p>
    </div>
  );
}
