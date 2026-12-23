import { useTranslation } from "react-i18next";
import { EndActions, ResultList, ScoreScreen } from "../game-kit";

interface WordBombEndProps {
  readonly winner: string;
  /** The players who are out, in the order in which they left the game. */
  readonly eliminated: readonly string[];
  readonly onLeave: () => void;
  readonly onPlayAgain: () => void;
}

/** The end of a game: the winner on top, the places behind below, and the way back to the line-up. */
export function WordBombEnd({ winner, eliminated, onLeave, onPlayAgain }: WordBombEndProps) {
  const { t } = useTranslation();
  // Whoever left last is second.
  const rows = [...eliminated]
    .reverse()
    .map((player, index) => ({ id: player, name: player, rank: index + 2, value: "" }));

  return (
    <ScoreScreen
      actions={<EndActions onMainMenu={onLeave} onPlayAgain={onPlayAgain} />}
      ariaLabel={t("wordBombGame.end.title")}
      celebrate
      eyebrow={t("wordBombGame.end.title")}
      winner={{ label: t("wordBombGame.end.winner"), names: winner }}
    >
      <ResultList label={t("wordBombGame.end.ranking")} pendingLabel="" rows={rows} />
    </ScoreScreen>
  );
}
