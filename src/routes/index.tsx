import { createRoute, redirect } from "@tanstack/react-router";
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
import { rootRoute } from "./root";

/** The game itself; its settings live in the search params, so a link opens the same game. */
export const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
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
  const search = indexRoute.useSearch();
  const navigate = indexRoute.useNavigate();

  /** Each tab keeps its settings in its address; the browser remembers the last ones used. */
  function remember({ previous, next, action }: GameChange) {
    if (next.settings !== previous.settings) {
      void navigate({ search: searchFromSettings(next.settings), replace: true });
    }
    if (next.settings !== previous.settings || action.type === "started") {
      saveSettings(next.settings);
    }
  }

  return (
    <GameProvider initial={settingsFromSearch(savedSettings(), search)} onChange={remember}>
      <GamePage />
    </GameProvider>
  );
}
