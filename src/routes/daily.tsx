import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DailyPage } from "~/features/daily/daily-page";
import { ErrorPage } from "~/features/shell/error-page";
import { dailySettings, dayOf } from "~/game/daily";
import { keepDaily, loadDaily } from "~/game/daily-run";
import { type GameChange, GameProvider } from "~/game/game-context";
import { savedSettings } from "~/game/search";

/** The day's challenge: one address every day, so a shared result leads to today's. */
export const Route = createFileRoute("/daily")({
  component: Daily,
  errorComponent: ErrorPage,
});

function Daily() {
  const [day, setDay] = useState(() => dayOf(Date.now()));
  const [record, setRecord] = useState(loadDaily);
  const settings = dailySettings(day, savedSettings().metroStyle);

  function keep(change: GameChange) {
    const played = keepDaily(day, change);
    if (played) {
      setRecord(played);
    }
  }

  return (
    <GameProvider key={day} initial={settings} onChange={keep}>
      <DailyPage day={day} record={record} onNewDay={setDay} />
    </GameProvider>
  );
}
