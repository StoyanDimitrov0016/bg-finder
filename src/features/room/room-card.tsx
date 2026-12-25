import { Check, Crown, Hourglass, Link as LinkIcon, LogOut, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { formatTime } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import { useCopy } from "~/lib/use-copy";
import type { PlayerView, RoomView } from "~/room/protocol";
import { standings } from "~/room/standings";
import { Avatar } from "./avatar";
import { useRoom } from "./room-context";
import { runLabel, shortRunLabel } from "./run-label";

interface RoomCardProps {
  onLeave: () => void;
}

/**
 * Who is in the room, always in sight: the code to share, then the players, in the order they
 * stand while a round is on. Beside the map on a wide screen, a strip above it on a narrow one.
 */
export function RoomCard({ onLeave }: RoomCardProps) {
  const { room, you, online, closed } = useRoom();
  const { t } = useLang();
  if (!room) {
    return null;
  }

  return (
    <aside className="glass short:right-[calc(var(--dock-w)+0.75rem)] absolute top-16 left-4 z-10 flex w-56 flex-col gap-2 rounded-2xl p-3 max-lg:inset-x-3 max-lg:top-14 max-lg:w-auto max-lg:flex-row max-lg:items-center max-lg:p-1.5">
      <ShareCode code={room.code} />
      <ul className="flex min-w-0 flex-col gap-0.5 max-lg:flex-1 max-lg:flex-row max-lg:overflow-x-auto">
        {inOrder(room).map((player) => (
          <PlayerRow key={player.id} player={player} room={room} isYou={player.id === you} />
        ))}
      </ul>
      {!online && (
        <output className="text-warning px-1 text-xs">
          {closed ? t.playingOn : t.reconnecting}
        </output>
      )}
      {online && room.closesInMs !== null && <ClosingIn />}
      <button
        type="button"
        onClick={onLeave}
        aria-label={t.leaveRoom}
        title={t.leaveRoom}
        className="text-muted-foreground hover:bg-foreground/8 hover:text-foreground flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition"
      >
        <LogOut className="size-4" />
        <span className="max-lg:hidden">{t.leaveRoom}</span>
      </button>
    </aside>
  );
}

/** During a round, the players as they stand, then those who came later; else as they joined. */
function inOrder(room: RoomView) {
  if (room.phase === "lobby") {
    return room.players;
  }

  const ranked = standings(room.players).map(({ player }) => player);
  return [...ranked, ...room.players.filter((player) => !player.run)];
}

interface PlayerRowProps {
  player: PlayerView;
  room: RoomView;
  isYou: boolean;
}

function PlayerRow({ player, room, isYou }: PlayerRowProps) {
  const { t } = useLang();
  const run = room.phase === "lobby" ? null : player.run;

  return (
    <li
      className="data-you:bg-foreground/8 flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm data-off:opacity-45"
      data-you={isYou ? "" : null}
      data-off={player.connected ? null : ""}
      title={player.name}
    >
      <Avatar name={player.avatar} className="size-6 text-sm" />
      {/* A narrow strip has room for names only before the results stand beside them. */}
      <span
        className="text-foreground min-w-0 flex-1 truncate max-lg:max-w-24 max-lg:data-playing:sr-only"
        data-playing={run ? "" : null}
      >
        {player.name}
      </span>
      {player.id === room.hostId && (
        <Crown aria-label={t.host} className="text-warning size-3.5 shrink-0" />
      )}
      {!player.connected && <WifiOff aria-label={t.away} className="size-3.5 shrink-0" />}
      {run && (
        <span className="text-foreground/85 flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums">
          {run.ended === "finished" && <Check className="text-success size-3.5" />}
          <span className="max-lg:sr-only">{runLabel(run, room.settings, t)}</span>
          <span aria-hidden="true" className="lg:hidden">
            {shortRunLabel(run, room.settings)}
          </span>
        </span>
      )}
    </li>
  );
}

/** The code, big enough to read out, and the link to send. */
function ShareCode({ code }: { code: string }) {
  const { t } = useLang();
  const { copied, copy } = useCopy();

  return (
    <button
      type="button"
      onClick={() => copy(`${window.location.origin}/room/${code}`)}
      title={t.copyLink}
      className="bg-foreground/6 hover:bg-foreground/12 flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-left transition max-lg:py-1"
    >
      <span className="min-w-0 flex-1">
        <span className="text-muted-foreground block text-[11px] max-lg:hidden">
          {copied ? t.linkCopied : t.roomCode}
        </span>
        <span className="text-foreground block text-xl font-bold tracking-[0.18em] max-lg:text-sm">
          {code}
        </span>
      </span>
      {copied ? (
        <Check className="text-success size-4 shrink-0" />
      ) : (
        <LinkIcon className="text-muted-foreground size-4 shrink-0" />
      )}
      <span className="sr-only">{copied ? t.linkCopied : t.copyLink}</span>
    </button>
  );
}

/** While nobody else is here: how long the room waits for them. */
function ClosingIn() {
  const { room, receivedAt } = useRoom();
  const { t } = useLang();
  const [now, setNow] = useState(receivedAt);

  useEffect(function runClosingClock() {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return function stopClosingClock() {
      clearInterval(timer);
    };
  }, []);

  const left = (room?.closesInMs ?? 0) - Math.max(0, now - receivedAt);
  return (
    <p className="text-muted-foreground shrink-0 px-1 text-xs tabular-nums">
      <Hourglass aria-hidden="true" className="mr-1 inline size-3 lg:hidden" />
      <span className="max-lg:sr-only">{t.closesIn} </span>
      {formatTime(left)}
    </p>
  );
}
