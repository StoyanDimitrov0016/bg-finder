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
  Zap,
} from "lucide-react";
import { useState } from "react";
import { useLang } from "~/lib/lang-context";
import { BADGES, type Badge } from "~/progress/badges";
import { BADGE_TEXT } from "./badge-text";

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
  const { lang, t } = useLang();
  const [open, setOpen] = useState<Badge | null>(null);
  const wonCount = BADGES.filter((badge) => won[badge]).length;
  const text = open ? BADGE_TEXT[lang][open] : null;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-6 gap-1 @md:grid-cols-12">
        {BADGES.map((badge) => {
          const Icon = BADGE_ICONS[badge];
          return (
            <button
              key={badge}
              type="button"
              aria-pressed={open === badge}
              aria-label={BADGE_TEXT[lang][badge].name}
              onClick={() => setOpen(open === badge ? null : badge)}
              data-won={won[badge] ? "" : null}
              className="short:h-7 text-muted-foreground/60 hover:bg-foreground/8 aria-pressed:bg-foreground/10 data-won:text-warning grid h-9 place-items-center rounded-lg transition"
            >
              <Icon className="size-5" />
            </button>
          );
        })}
      </div>
      <p className="short:min-h-4 short:truncate text-muted-foreground min-h-8 text-center text-xs text-balance">
        {text ? (
          <>
            <span className="text-foreground/85 font-semibold">{text.name}</span>: {text.how}
          </>
        ) : (
          `${t.badges}: ${wonCount}/${BADGES.length}`
        )}
      </p>
    </div>
  );
}
