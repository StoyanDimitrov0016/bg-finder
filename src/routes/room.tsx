import { createRoute, notFound, redirect } from "@tanstack/react-router";
import { RoomPage } from "~/features/room/room-page";
import { ErrorPage } from "~/features/shell/error-page";
import { RoomCodeSchema } from "~/room/protocol";
import { rootRoute } from "./root";

/** A room, by its code: the link players send each other. */
export const roomRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/room/$code",
  beforeLoad: ({ params }) => {
    const code = params.code.toUpperCase();
    if (!RoomCodeSchema.safeParse(code).success) {
      throw notFound();
    }

    if (code !== params.code) {
      throw redirect({ to: "/room/$code", params: { code }, replace: true });
    }
  },
  component: Room,
  errorComponent: ErrorPage,
});

function Room() {
  const { code } = roomRoute.useParams();
  return <RoomPage key={code} code={code} />;
}
