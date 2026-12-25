import { motion } from "motion/react";
import { formatTime } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import type { RoomView } from "~/room/protocol";
import { standings } from "~/room/standings";
import { Avatar } from "./avatar";
import { runLabel } from "./run-label";

const MEDALS: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

interface LeaderboardProps {
  room: RoomView;
  you: string | null;
}

/** The finished round: everyone's place, result and time. */
export function Leaderboard({ room, you }: LeaderboardProps) {
  const { t } = useLang();

  return (
    <ol aria-label={t("leaderboard")} className="flex max-h-[38dvh] flex-col gap-1 overflow-y-auto">
      {standings(room.players).map(({ player, run, place }, index) => (
        <motion.li
          key={player.id}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.08 }}
          className="bg-foreground/4 data-you:bg-good/12 flex items-center gap-3 rounded-xl px-3 py-2"
          data-you={player.id === you ? "" : null}
        >
          <span className="text-muted-foreground w-6 text-center font-bold tabular-nums">
            {run.score > 0 ? (MEDALS[place] ?? place) : "–"}
          </span>
          <Avatar name={player.avatar} className="size-8" />
          <span className="text-foreground min-w-0 flex-1 truncate text-left font-medium">
            {player.name}
            {player.id === you && <span className="text-muted-foreground"> ({t("you")})</span>}
          </span>
          <span className="text-foreground text-sm font-semibold tabular-nums">
            {runLabel(run, room.settings, t)}
          </span>
          {/* A route that got nowhere has no time worth showing. */}
          {(room.settings.mode !== "route" || run.score > 0) && (
            <span className="text-muted-foreground min-w-10 text-right text-sm tabular-nums @md:min-w-20">
              {run.ms === null ? t("unfinished") : formatTime(run.ms)}
            </span>
          )}
        </motion.li>
      ))}
    </ol>
  );
}
