import { Link } from "@tanstack/react-router";
import { CalendarDays, Flame, Star } from "lucide-react";
import { useState } from "react";
import { currentStreak, dayOf } from "~/game/daily";
import { loadDaily } from "~/game/daily-run";
import { levelOf } from "~/progress/progress";
import { useProgress } from "~/progress/progress-store";
import { useLang } from "~/lib/lang-context";

interface HeaderMenuProps {
  onProgress: () => void;
}

/** The daily challenge, with a dot until it's played, and the player's level. */
export function HeaderMenu({ onProgress }: HeaderMenuProps) {
  const { t } = useLang();
  const { progress } = useProgress();
  const [{ played, streak }] = useState(() => {
    const today = dayOf(Date.now());
    const record = loadDaily();
    return { played: record?.day === today, streak: currentStreak(record, today) };
  });

  return (
    <nav className="glass flex items-center rounded-full p-0.5 text-sm">
      <Link
        to="/daily"
        title={t.dailyTitle}
        className="text-foreground/85 hover:bg-foreground/10 hover:text-foreground flex items-center gap-1.5 rounded-full px-3 py-1 transition"
      >
        <span className="relative">
          <CalendarDays className="size-4" />
          {!played && <span className="bg-fair absolute -top-0.5 -right-0.5 size-2 rounded-full" />}
        </span>
        {t.daily}
        {streak > 0 && (
          <span className="text-warning flex items-center gap-0.5 tabular-nums">
            <Flame className="size-3.5" />
            {streak}
          </span>
        )}
      </Link>
      <button
        type="button"
        onClick={onProgress}
        title={t.progress}
        className="text-foreground/85 hover:bg-foreground/10 hover:text-foreground flex items-center gap-1.5 rounded-full px-3 py-1 transition"
      >
        <Star className="size-4" />
        <span className="max-sm:sr-only">{t.level}</span>
        <span className="tabular-nums">{levelOf(progress.xp).level}</span>
      </button>
    </nav>
  );
}
