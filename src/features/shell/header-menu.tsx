import { Link } from "@tanstack/react-router";
import { CalendarDays, Flame } from "lucide-react";
import { useState } from "react";
import { currentStreak, dayOf } from "~/game/daily";
import { loadDaily } from "~/game/daily-run";
import { useLang } from "~/lib/lang-context";

/** The menu's way to the daily challenge: a dot until it's played, then the days in a row. */
export function HeaderMenu() {
  const { t } = useLang();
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
        className="flex items-center gap-1.5 rounded-full px-3 py-1 text-slate-200 transition hover:bg-white/10 hover:text-white"
      >
        <span className="relative">
          <CalendarDays className="size-4" />
          {!played && (
            <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-amber-300" />
          )}
        </span>
        {t.daily}
        {streak > 0 && (
          <span className="flex items-center gap-0.5 text-amber-300 tabular-nums">
            <Flame className="size-3.5" />
            {streak}
          </span>
        )}
      </Link>
    </nav>
  );
}
