import { Link, useNavigate } from "@tanstack/react-router";
import { DoorClosed, Users } from "lucide-react";
import { useState } from "react";
import { GameScreen } from "~/features/game/game-screen";
import { StatusPage } from "~/features/shell/status-page";
import { useGame, useGameDispatch } from "~/game/game-context";
import { savedSettings, searchFromSettings } from "~/game/search";
import type { MessageKey } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import { PlayerNameSchema } from "~/room/protocol";
import { type Guest, enterRoom, forgetRoom, isInRoom, loadGuest, saveGuest } from "./guest";
import { ProfilePicker } from "./profile-picker";
import { RoomCard } from "./room-card";
import { RoomProvider, useRoom } from "./room-context";
import { RoomDock, roomPanel } from "./room-dock";
import type { RoomConnection } from "./use-room-connection";
import { Button, buttonVariants } from "~/ui/button";

interface RoomPageProps {
  code: string;
}

/** A room's address: first who you are, unless this browser is in the room already. */
export function RoomPage({ code }: RoomPageProps) {
  const { lang } = useLang();
  const [guest, setGuest] = useState(() => loadGuest(lang));
  const [entered, setEntered] = useState(() => isInRoom(code));

  if (!entered) {
    return (
      <Invitation
        guest={guest}
        onJoin={(joining) => {
          setGuest(joining);
          enterRoom(code);
          setEntered(true);
        }}
      />
    );
  }

  return (
    <RoomProvider code={code} guest={guest}>
      <RoomScreen />
    </RoomProvider>
  );
}

interface InvitationProps {
  guest: Guest;
  onJoin: (guest: Guest) => void;
}

/** What a friend's link opens: pick a name and an avatar, then join. */
function Invitation({ guest, onJoin }: InvitationProps) {
  const { t } = useLang();
  const [profile, setProfile] = useState(guest.profile);
  const name = PlayerNameSchema.safeParse(profile.name);

  return (
    <StatusPage icon={<Users className="text-success size-9" />} title={t("joinTitle")}>
      <form
        className="flex w-full flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (name.success) {
            onJoin(saveGuest(guest, { ...profile, name: name.data }));
          }
        }}
      >
        <ProfilePicker profile={profile} onChange={setProfile} />
        <Button type="submit" disabled={!name.success} size="lg">
          {t("join")}
        </Button>
      </form>
    </StatusPage>
  );
}

type Closed = NonNullable<RoomConnection["closed"]>;

const CLOSED_HINTS = {
  notFound: "closedNotFound",
  full: "closedFull",
  alone: "closedAlone",
  idle: "closedIdle",
  expired: "closedExpired",
  tooMuch: "closedTooMuch",
  replaced: "closedReplaced",
  left: "closedNotFound",
  invalid: "closedTooMuch",
  off: "refusedOff",
  unreachable: "closedUnreachable",
} as const satisfies Record<Closed, MessageKey>;

/** The room: its card and the game, or why it closed. */
function RoomScreen() {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { room, you, closed, send } = useRoom();
  const { t } = useLang();
  const navigate = useNavigate();

  function leaveRoom() {
    send({ type: "leave" });
    forgetRoom();
    const settings = room ? room.settings : savedSettings();
    // In the room's place: Back doesn't walk into it again.
    void navigate({ to: "/", search: searchFromSettings(settings), replace: true });
  }

  /** Ends this player's round where it stands, and waits for the others. */
  function giveUp() {
    // Before the countdown is over there is nothing to give up on.
    if (!state.clockPending) {
      dispatch({ type: "gaveUp", now: Date.now() });
    }
  }

  // A run in progress outlives its room: the player finishes it on their own.
  const playing = state.phase === "playing";
  if (closed && (state.phase === "setup" || room?.phase !== "playing")) {
    return <RoomClosed reason={closed} />;
  }

  const panel = roomPanel({ room, you, closed, playing });
  return (
    <GameScreen
      panelKey={panel}
      aside={<RoomCard onLeave={leaveRoom} />}
      mapLocked={room?.hostId !== you || room?.phase !== "lobby"}
      onRestart={null}
      racing
      onQuit={closed ? leaveRoom : giveUp}
      quitLabel={closed ? t("leaveRoom") : t("giveUp")}
    >
      <RoomDock panel={panel} onLeave={leaveRoom} />
    </GameScreen>
  );
}

function RoomClosed({ reason }: { reason: Closed }) {
  const { room } = useRoom();
  const { t } = useLang();
  const settings = room ? room.settings : savedSettings();

  return (
    <StatusPage
      icon={<DoorClosed className="text-muted-foreground size-9" />}
      title={t("roomClosed")}
      hint={t(CLOSED_HINTS[reason])}
    >
      <Link to="/" search={searchFromSettings(settings)} className={buttonVariants()}>
        {t("notFoundBack")}
      </Link>
    </StatusPage>
  );
}
