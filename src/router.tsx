import { createRouter } from "@tanstack/react-router";
import { indexRoute } from "./routes/index";
import { rootRoute } from "./routes/root";

// Code-based routes: a handful of pages needs no generated route tree. Future pages (a room, a
// leaderboard) join this list.
const routeTree = rootRoute.addChildren({ indexRoute });

export const router = createRouter({ routeTree, defaultPreload: "intent" });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
