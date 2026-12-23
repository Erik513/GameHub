import { useTranslation } from "react-i18next";
import type { ImposterView } from "../../app/imposterGame";
import { Button } from "../components";
import { ScoreScreen } from "../game-kit";

/** The end of a game: who won, who the imposter was, the word and, after a secret vote, who chose whom. */
export function ImposterEnd({
  view,
  onLeave,
}: {
  readonly view: Extract<ImposterView, { status: "finished" }>;
  readonly onLeave: () => void;
}) {
  const { t } = useTranslation();
  const { imposter, vote, groupWinners } = view;
  const winners = !view.imposterWon
    ? t("imposterGame.end.others")
    : [t("imposterGame.end.imposter"), ...groupWinners].join(", ");
  return (
    <ScoreScreen
      actions={
        <Button data-next onClick={onLeave} variant="success">
          {t("imposterGame.end.again")}
        </Button>
      }
      ariaLabel={t("imposterGame.phase.finished")}
      celebrate
      suspense
      eyebrow={t("imposterGame.phase.finished")}
      winner={{
        label: t("imposterGame.end.winner"),
        names: winners,
      }}
    >
      <dl className="im-solution">
        <dt>{t("imposterGame.end.was")}</dt>
        <dd>{imposter}</dd>
        <dt>{t("imposterGame.roles.word")}</dt>
        <dd lang={view.settings.language}>{view.word}</dd>
      </dl>
      {vote.mode === "secret" && (
        <ul aria-label={t("imposterGame.end.votes")} className="im-ballots">
          {vote.ballots.map(({ voter, candidate }) => (
            <li key={voter}>
              <span>
                {voter} → <strong>{candidate}</strong>
              </span>
              {voter !== imposter && candidate === imposter && (
                <span aria-label={t("imposterGame.end.right")} role="img">
                  ✓
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </ScoreScreen>
  );
}
