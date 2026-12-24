import { createRouter } from "@tanstack/react-router";
import { indexRoute } from "./routes/index";
import { roomRoute } from "./routes/room";
import { rootRoute } from "./routes/root";

// Code-based routes: a handful of pages needs no generated route tree. Future pages join
// this list.
const routeTree = rootRoute.addChildren({ indexRoute, roomRoute });

export const router = createRouter({ routeTree, defaultPreload: "intent" });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
