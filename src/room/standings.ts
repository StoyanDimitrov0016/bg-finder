import type { PlayerView, Run } from "./protocol";

export interface Standing {
  player: PlayerView;
  run: Run;
  /** 1 for the winner; players with the same score and time share a place. */
  place: number;
}

function compareRuns(a: Run, b: Run) {
  // With nothing scored there is nothing to be fast at: giving up at once would win.
  if (a.score === 0 && b.score === 0) {
    return 0;
  }

  // The higher score first; then those who finished; then the faster.
  const finished = Number(b.ended === "finished") - Number(a.ended === "finished");
  return b.score - a.score || finished || (a.ms ?? 0) - (b.ms ?? 0);
}

/** The round's players, best first. Those who came after it started are not in it. */
export function standings(players: PlayerView[]): Standing[] {
  const runs = players
    .flatMap((player) => (player.run ? [{ player, run: player.run }] : []))
    .toSorted((a, b) => compareRuns(a.run, b.run));

  const placed: Standing[] = [];
  for (const [index, entry] of runs.entries()) {
    const above = placed.at(-1);
    const tied = above && compareRuns(above.run, entry.run) === 0;
    placed.push({ ...entry, place: tied ? above.place : index + 1 });
  }

  return placed;
}
