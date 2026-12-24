import { Check, Crown, Hourglass, Link as LinkIcon, LogOut, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { formatTime } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import type { PlayerView, RoomView } from "~/room/protocol";
import { standings } from "~/room/standings";
import { Avatar } from "./avatar";
import { useRoom } from "./room-context";
import { runLabel } from "./run-label";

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
        <output className="px-1 text-xs text-amber-200">
          {closed ? t.playingOn : t.reconnecting}
        </output>
      )}
      {online && room.closesInMs !== null && <ClosingIn />}
      <button
        type="button"
        onClick={onLeave}
        aria-label={t.leaveRoom}
        title={t.leaveRoom}
        className="flex shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-400 transition hover:bg-white/8 hover:text-white"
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
      className="flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm data-off:opacity-45 data-you:bg-white/8"
      data-you={isYou ? "" : null}
      data-off={player.connected ? null : ""}
      title={player.name}
    >
      <Avatar name={player.avatar} className="size-6 text-sm" />
      <span className="min-w-0 flex-1 truncate text-slate-100 max-lg:hidden">{player.name}</span>
      {player.id === room.hostId && (
        <Crown aria-label={t.host} className="size-3.5 shrink-0 text-amber-300" />
      )}
      {!player.connected && <WifiOff aria-label={t.away} className="size-3.5 shrink-0" />}
      {run && (
        <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-300 tabular-nums">
          {run.ended === "finished" && <Check className="size-3.5 text-emerald-300" />}
          {runLabel(run, room.settings, t)}
        </span>
      )}
    </li>
  );
}

/** The code, big enough to read out, and the link to send. */
function ShareCode({ code }: { code: string }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);

  useEffect(
    function clearCopiedMark() {
      if (!copied) {
        return;
      }

      const timer = setTimeout(() => setCopied(false), 1800);
      return function stopClearing() {
        clearTimeout(timer);
      };
    },
    [copied],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/room/${code}`);
      setCopied(true);
    } catch {
      // The clipboard can be blocked; the code is on screen, and so is the address.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      title={t.copyLink}
      className="flex shrink-0 items-center gap-2 rounded-xl bg-white/6 px-3 py-2 text-left transition hover:bg-white/12 max-lg:py-1"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] text-slate-400 max-lg:hidden">
          {copied ? t.linkCopied : t.roomCode}
        </span>
        <span className="block text-xl font-bold tracking-[0.18em] text-white max-lg:text-sm">
          {code}
        </span>
      </span>
      {copied ? (
        <Check className="size-4 shrink-0 text-emerald-300" />
      ) : (
        <LinkIcon className="size-4 shrink-0 text-slate-400" />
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
    <p className="shrink-0 px-1 text-xs text-slate-400 tabular-nums">
      <Hourglass aria-hidden="true" className="mr-1 inline size-3 lg:hidden" />
      <span className="max-lg:sr-only">{t.closesIn} </span>
      {formatTime(left)}
    </p>
  );
}
