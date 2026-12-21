import { createRoute, redirect } from "@tanstack/react-router";
import { GamePage } from "~/features/game/game-page";
import { ErrorPage } from "~/features/shell/error-page";
import { GameProvider } from "~/game/game-context";
import { canonicalSearch, GameSearchSchema } from "~/game/search";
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
  return (
    <GameProvider search={indexRoute.useSearch()}>
      <GamePage />
    </GameProvider>
  );
}
