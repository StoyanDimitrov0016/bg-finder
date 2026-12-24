import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./route-tree.gen";

/** Start calls this once in the browser, and once when it builds the page. */
export function getRouter() {
  return createRouter({ routeTree, defaultPreload: "intent" });
}
