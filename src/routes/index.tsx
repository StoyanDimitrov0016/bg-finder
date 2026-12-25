import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { GamePage } from "~/features/game/game-page";
import { ErrorPage } from "~/features/shell/error-page";
import { type GameChange, GameProvider } from "~/game/game-context";
import {
  GameSearchSchema,
  canonicalSearch,
  saveSettings,
  savedSettings,
  searchFromSettings,
  settingsFromSearch,
} from "~/game/search";
import { keepRun } from "~/game/solo-run";
import { menuSettings } from "~/game/state";

/** The game itself; its settings live in the search params, so a link opens the same game. */
export const Route = createFileRoute("/")({
  validateSearch: GameSearchSchema,
  // The address always names the whole game, so it can be copied as a link at any moment.
  beforeLoad: ({ search }) => {
    const canonical = canonicalSearch(search);
    if (canonical) {
      throw redirect({ to: "/", search: canonical, replace: true });
    }
  },
  component: Index,
  // Inside the root layout, so the header and language survive a failed render.
  errorComponent: ErrorPage,
});

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  // The logo opens the page afresh: unlike quitting, that still offers an unfinished game.
  const [visit, setVisit] = useState(0);

  /** Each tab keeps its settings in its address; the browser remembers the last ones used. */
  function remember({ previous, next, action }: GameChange) {
    // Practice has settings of its own; what counts here is the menu's choice.
    const chosen = menuSettings(next);
    const changed = chosen !== menuSettings(previous);
    if (changed) {
      void navigate({ search: searchFromSettings(chosen), replace: true });
    }
    if (changed || action.type === "started") {
      saveSettings(chosen);
    }
    keepRun({ previous, next, action });
  }

  return (
    <GameProvider
      key={visit}
      initial={settingsFromSearch(savedSettings(), search)}
      onChange={remember}
    >
      <GamePage onHome={() => setVisit(visit + 1)} />
    </GameProvider>
  );
}
