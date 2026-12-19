import { useTranslation } from "react-i18next";
import { tiebreakFollows, type TabooOutcome } from "../../business/games/taboo/stateMachine";
import { Button, Toast } from "../components";
import { ScoreScreen, TurnStrip } from "../game-kit";
import { TabooRoundReview } from "./TabooRoundReview";
import type { EndedState, OverviewData } from "./tabooSetupModel";

interface TabooTurnOverviewProps {
  canFinishEarly: boolean;
  deckEmpty: boolean;
  /** The finished turn whose results are reviewed; undefined before the first turn. */
  ended: EndedState | undefined;
  onFinish: () => void;
  onNewSetup: () => void;
  onRevise: (cardId: string, outcome: TabooOutcome) => void;
  onStart: () => void;
  overview: OverviewData;
}

/** Between two turns: who is next, the scores and the review of the turn that just ended. */
export function TabooTurnOverview({
  canFinishEarly,
  deckEmpty,
  ended,
  onFinish,
  onNewSetup,
  onRevise,
  onStart,
  overview,
}: TabooTurnOverviewProps) {
  const { t } = useTranslation();

  // With a tie at the top the game goes on with the tiebreak, so the button must not promise the result.
  const toTiebreak = tiebreakFollows(overview.configuration, overview.scores);
  const finishLabel = t(toTiebreak ? "tabooTiebreak.start" : "tabooResult.show");

  const roundText =
    overview.turn &&
    (overview.configuration.roundsPerTeam === "unlimited"
      ? t("tabooRound.roundOfUnlimited", { round: overview.turn.round })
      : t("tabooRound.roundOf", {
          round: overview.turn.round,
          total: overview.configuration.roundsPerTeam,
        }));

  // The round of all rounds, one step per round (not per team); there is no bar when the game has no fixed length.
  const rounds = overview.configuration.roundsPerTeam;
  const progress =
    rounds === "unlimited"
      ? undefined
      : { max: rounds, value: overview.turn ? overview.turn.round : rounds };

  // The points the team got in the turn that just ended (a corrected result counts).
  const gains = ended
    ? overview.configuration.teams.map((_, index) =>
        index === ended.turn.teamIndex
          ? ended.results.filter((result) => result.outcome === "correct").length
          : undefined,
      )
    : undefined;

  return (
    <ScoreScreen
      actions={
        <>
          {canFinishEarly && (
            <Button variant="secondary" onClick={() => onFinish()}>
              {finishLabel}
            </Button>
          )}
          {overview.turn ? (
            <>
              <TurnStrip
                hiddenLabel={t("tabooRound.upNext")}
                name={overview.configuration.teams[overview.turn.teamIndex]?.name ?? ""}
              />
              <Button variant="success" onClick={() => onStart()} disabled={deckEmpty}>
                {t("tabooRound.start")}
              </Button>
            </>
          ) : (
            <Button variant="success" onClick={() => onFinish()}>
              {finishLabel}
            </Button>
          )}
        </>
      }
      ariaLabel={t("tabooRound.overview")}
      intro={
        <>
          {!overview.turn && (
            <p>{t(toTiebreak ? "tabooRound.tieNext" : "tabooRound.allRoundsPlayed")}</p>
          )}
        </>
      }
      {...(progress ? { progress } : {})}
      {...(roundText ? { round: roundText } : {})}
      stackedActions={canFinishEarly}
      standings={{
        ...(gains ? { gains } : {}),
        scores: overview.scores,
        tabLabel: t("tabooRound.standingsTab"),
        teams: overview.configuration.teams,
        title: t("tabooRound.standings"),
      }}
      {...(ended
        ? {
            // The cards of the turn that just ended are a second tab; only it scrolls with them.
            extraTab: {
              label: t("tabooRound.reviewTab", { count: ended.results.length }),
              content: (
                <TabooRoundReview
                  results={ended.results}
                  teamName={ended.configuration.teams[ended.turn.teamIndex]?.name ?? ""}
                  onRevise={(cardId, outcome) => onRevise(cardId, outcome)}
                />
              ),
            },
          }
        : {})}
    >
      {deckEmpty && (
        <>
          <Toast title={t("tabooRound.empty")} tone="error">
            {t("tabooRound.exhausted")}
          </Toast>
          <Button variant="secondary" onClick={() => onNewSetup()}>
            {t("tabooResult.newSetup")}
          </Button>
        </>
      )}
    </ScoreScreen>
  );
}
