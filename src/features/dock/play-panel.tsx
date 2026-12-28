import { useGame } from "~/game/game-context";
import { AnswerPanel } from "./answer-panel";
import { ComparePanel } from "./compare-panel";
import { EstimatePanel } from "./estimate-panel";

/** The dock while playing: what the question asks for decides how it is answered. */
export function PlayPanel() {
  const { settings, seed, index } = useGame();
  if (settings.mode === "compare") {
    return <ComparePanel />;
  }

  // A new question, or a new game, starts with nothing on its scale.
  return settings.mode === "estimate" ? (
    <EstimatePanel key={`${seed}-${index}`} />
  ) : (
    <AnswerPanel />
  );
}
