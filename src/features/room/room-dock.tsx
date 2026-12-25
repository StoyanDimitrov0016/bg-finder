import { Flag, LogOut, Play, SlidersHorizontal } from "lucide-react";
import { PlayPanel } from "~/features/dock/play-panel";
import { QuizResult } from "~/features/dock/result-panel";
import { RouteResult } from "~/features/dock/route-result";
import { describeGame } from "~/features/dock/settings-summary";
import { GamePicker } from "~/features/dock/setup-panel";
import { useGame } from "~/game/game-context";
import { routeOutcome } from "~/game/scoreboard";
import { canStart } from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import type { RoomView } from "~/room/protocol";
import { Leaderboard } from "./leaderboard";
import { useRoom } from "./room-context";
import type { RoomConnection } from "./use-room-connection";
import { Button } from "~/ui/button";
import { Spinner } from "~/ui/spinner";

type RoomPanel = "connecting" | "host" | "guest" | "playing" | "waiting" | "results" | "alone";

interface RoomPanelOptions {
  room: RoomView | null;
  you: string | null;
  closed: RoomConnection["closed"];
  /** Whether this browser's own game is on. */
  playing: boolean;
}

/** Which panel the dock shows. */
export function roomPanel({ room, you, closed, playing }: RoomPanelOptions): RoomPanel {
  if (playing) {
    return "playing";
  }

  if (closed) {
    return "alone";
  }

  if (!room) {
    return "connecting";
  }

  if (room.phase === "lobby") {
    return room.hostId === you ? "host" : "guest";
  }

  return room.phase === "results" ? "results" : "waiting";
}

interface LeaveProps {
  onLeave: () => void;
}

interface RoomDockProps extends LeaveProps {
  /** Passed in, not read here, so a panel fading out keeps showing what it was. */
  panel: RoomPanel;
}

/** The dock in a room, from choosing the game to the leaderboard. */
export function RoomDock({ panel, onLeave }: RoomDockProps) {
  switch (panel) {
    case "connecting": {
      return <Connecting onLeave={onLeave} />;
    }
    case "host": {
      return <HostLobby onLeave={onLeave} />;
    }
    case "guest": {
      return <GuestLobby />;
    }
    case "playing": {
      return <PlayPanel />;
    }
    case "waiting": {
      return <Waiting />;
    }
    case "results": {
      return <Results />;
    }
    case "alone": {
      return <FinishedAlone onLeave={onLeave} />;
    }
  }
}

function Connecting({ onLeave }: LeaveProps) {
  const { t } = useLang();
  return (
    <div className="text-foreground/85 flex items-center gap-2">
      <Spinner />
      <span className="flex-1">{t("connecting")}</span>
      <Button onClick={onLeave} variant="outline">
        <LogOut />
        {t("leaveRoom")}
      </Button>
    </div>
  );
}

/** The host picks the game with the same menu as solo, and starts it for everyone. */
function HostLobby({ onLeave }: LeaveProps) {
  const { settings } = useGame();
  const { room, online, send } = useRoom();
  const { t } = useLang();
  const here = room?.players.filter((player) => player.connected).length ?? 0;
  const company = here > 1;

  return (
    <div className="flex flex-col gap-3">
      <GamePicker />
      {company ? (
        <Button
          onClick={() => send({ type: "start", settings })}
          disabled={!online || !canStart(settings)}
          size="lg"
        >
          <Play className="fill-current" />
          {t("startForAll")}
          <span className="text-primary-foreground/75 text-sm font-medium tabular-nums">
            ({here})
          </span>
        </Button>
      ) : (
        <div className="flex items-center gap-3">
          <p className="text-foreground/85 min-w-0 flex-1 text-sm text-balance">
            {t("needCompany")}
          </p>
          <Button onClick={onLeave} variant="outline" size="lg">
            <LogOut />
            {t("playSolo")}
          </Button>
        </div>
      )}
    </div>
  );
}

function GuestLobby() {
  const { room } = useRoom();
  const { lang, t } = useLang();
  if (!room) {
    return null;
  }

  const game = describeGame(room.settings, lang, t);
  return (
    <div className="flex flex-col items-center gap-1 py-3 text-center">
      <div className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
        {t("hostChooses")}
      </div>
      <div className="text-foreground text-xl font-semibold">{game.title}</div>
      <div className="text-foreground/85 text-sm">{game.detail}</div>
    </div>
  );
}

/** This player's own result, once they are done. */
function OwnResult() {
  const state = useGame();
  if (state.phase !== "done") {
    return null;
  }

  return state.route ? (
    <RouteResult route={state.route} title={routeOutcome(state)} />
  ) : (
    <QuizResult />
  );
}

/** Done before the others, or here since the middle of a round. */
function Waiting() {
  const { room, you, send } = useRoom();
  const { t } = useLang();
  const inRound = room?.players.find((player) => player.id === you)?.run;

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <OwnResult />
      <div className="text-foreground/85 flex items-center gap-2 text-sm">
        <Spinner />
        {inRound ? t("waitingOthers") : t("joinNext")}
      </div>
      {room?.hostId === you && (
        <Button onClick={() => send({ type: "endRound" })} variant="outline">
          <Flag />
          {t("endRound")}
        </Button>
      )}
    </div>
  );
}

/** The round is over: the leaderboard, and the host's next move. */
function Results() {
  const { settings } = useGame();
  const { room, you, online, send } = useRoom();
  const { lang, t } = useLang();
  if (!room) {
    return null;
  }

  const here = room.players.filter((player) => player.connected).length;
  const game = describeGame(room.settings, lang, t);
  return (
    <div className="flex flex-col gap-3">
      <div className="text-center">
        <div className="text-foreground/85 text-sm">
          {game.title}
          <span className="text-muted-foreground ml-2">{game.detail}</span>
        </div>
      </div>
      <Leaderboard room={room} you={you} />
      {room.hostId === you ? (
        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={() => send({ type: "backToLobby" })}
            disabled={!online}
            variant="outline"
            size="lg"
          >
            <SlidersHorizontal />
            {t("changeGame")}
          </Button>
          <Button
            onClick={() => send({ type: "start", settings })}
            disabled={!online || here < 2 || !canStart(settings)}
            size="lg"
          >
            <Play className="fill-current" />
            {t("again")}
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground py-2 text-center text-sm">{t("waitingHost")}</p>
      )}
    </div>
  );
}

/** The room closed during the run, which was played to its end anyway. */
function FinishedAlone({ onLeave }: LeaveProps) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <OwnResult />
      <Button onClick={onLeave} size="lg" className="w-full">
        {t("quit")}
      </Button>
    </div>
  );
}
