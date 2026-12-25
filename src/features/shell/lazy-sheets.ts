import { lazyRouteComponent } from "@tanstack/react-router";

/*
 * The sheets' code loads when one is first opened. The router's loader rather than React's
 * `lazy`: when a deploy has replaced the file under an open tab, it reloads the page once.
 */

export const SettingsSheet = lazyRouteComponent(() => import("./settings-sheet"), "SettingsSheet");

export const ProgressSheet = lazyRouteComponent(
  () => import("~/features/progress/progress-sheet"),
  "ProgressSheet",
);

export const FriendsSheet = lazyRouteComponent(
  () => import("~/features/room/friends-sheet"),
  "FriendsSheet",
);
