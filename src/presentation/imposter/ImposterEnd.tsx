import { useTranslation } from "react-i18next";
import type { ImposterView } from "../../app/imposterGame";
import { Button } from "../components";
import { ResultList, ScoreScreen } from "../game-kit";

/** The end of a game: who won, who the imposter was, the word and, after a secret vote, the votes. */
export function ImposterEnd({
  view,
  onLeave,
}: {
  readonly view: Extract<ImposterView, { status: "finished" }>;
  readonly onLeave: () => void;
}) {
  const { t } = useTranslation();
  const totals = view.lastVote?.totals;
  return (
    <ScoreScreen
      actions={
        <Button onClick={onLeave} variant="success">
          {t("imposterGame.end.again")}
        </Button>
      }
      ariaLabel={t("imposterGame.phase.finished")}
      celebrate
      eyebrow={t("imposterGame.phase.finished")}
      winner={{
        label: t("imposterGame.end.winner"),
        names: t(`imposterGame.end.${view.winner}`),
      }}
    >
      <dl className="im-solution">
        <dt>{t("imposterGame.end.was")}</dt>
        <dd>{view.imposter}</dd>
        <dt>{t("imposterGame.roles.word")}</dt>
        <dd lang={view.settings.language}>{view.word}</dd>
      </dl>
      {totals && (
        <ResultList
          label={t("imposterGame.end.votes")}
          pendingLabel=""
          rows={totals.map(({ candidate, votes }) => ({
            id: candidate,
            name: candidate,
            rank: 1 + totals.filter((other) => other.votes > votes).length,
            value: String(votes),
          }))}
        />
      )}
    </ScoreScreen>
  );
}
