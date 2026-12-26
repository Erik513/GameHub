import { useTranslation } from "react-i18next";
import { CardSlide, EndGameButton, TurnScreen, TurnSidebar } from "../game-kit";
import {
  countSkips,
  type TabooEvent,
  type TabooState,
} from "../../business/games/taboo/stateMachine";
import { Button, ConfirmButton } from "../components";
import { TimerHud, useCountdown } from "../game-kit";
import { monotonicNow } from "../monotonicClock";
import { TabooCardWords } from "./TabooCardWords";
import { TabooTurnActions } from "./TabooTurnActions";
import { useTabooKeyLines } from "./useTabooKeyLines";

type RunningRound = Extract<TabooState, { status: "roundRunning" }>;

interface TabooRoundProps {
  deadline: number;
  dispatch: (event: TabooEvent) => void;
  /** Gives the game up and returns to the main menu. */
  onEndGame: () => void;
  onResume: () => void;
  onRestart: () => void;
  paused: boolean;
  restartUnavailable?: boolean;
  state: RunningRound;
}

export function TabooRound({
  deadline,
  dispatch,
  onEndGame,
  onResume,
  onRestart,
  paused,
  restartUnavailable = false,
  state,
}: TabooRoundProps) {
  const { t } = useTranslation();
  const keyLines = useTabooKeyLines(paused);
  const { card, configuration, turn } = state;
  const { round, teamIndex } = turn;
  const { skipsPerRound } = configuration;
  const skipsLeft =
    skipsPerRound === undefined
      ? undefined
      : Math.max(0, skipsPerRound - countSkips(state.results));
  const skipHint =
    skipsPerRound === undefined || skipsLeft === undefined
      ? undefined
      : skipsPerRound === 1
        ? t("tabooRound.skipOnce")
        : t("tabooRound.skipsLeft", { left: skipsLeft, total: skipsPerRound });
  const skipsUsedUp = skipsPerRound !== undefined && countSkips(state.results) >= skipsPerRound;
  const { fraction, seconds } = useCountdown({
    deadline,
    durationMs: configuration.roundDurationSeconds * 1000,
    onElapsed: () => dispatch({ type: "endRound", turn: { round, teamIndex } }),
    paused,
  });

  return (
    <TurnScreen
      className="taboo-round taboo-round--running taboo-round--with-sidebar"
      label={t("tabooRound.title")}
    >
      <TimerHud
        fraction={fraction}
        meta={
          configuration.roundsPerTeam === "unlimited"
            ? t("tabooRound.roundOfUnlimited", { round })
            : t("tabooRound.roundOf", { round, total: configuration.roundsPerTeam })
        }
        remainingSeconds={seconds}
        time={String(seconds)}
        timerLabel={t("tabooRound.seconds", { seconds })}
        title={configuration.teams[teamIndex]?.name ?? ""}
      />
      <CardSlide cardKey={card.id} turns>
        <div className="kit-card-room">
          {paused ? (
            <div className="kit-playing-card taboo-round__card taboo-round__card--paused">
              <h2>{t("tabooRound.paused")}</h2>
              <p>{t("tabooRound.pausedHint")}</p>
              <Button variant="success" onClick={onResume}>
                {t("navigation.resume")}
              </Button>
              {restartUnavailable && <p role="alert">{t("tabooRound.noNewCards")}</p>}
              <ConfirmButton
                armedLabel={t("tabooRound.restartRoundConfirm")}
                idleLabel={t("tabooRound.restartRound")}
                onConfirm={onRestart}
              >
                {t("tabooRound.restartRound")}
              </ConfirmButton>
              {/* Ending the round cannot be undone, so it needs a second tap like the restart. */}
              <ConfirmButton
                armedLabel={t("tabooRound.endRoundConfirm")}
                idleLabel={t("tabooRound.endRound")}
                onConfirm={() => dispatch({ type: "endRound", turn })}
              >
                {t("tabooRound.endRound")}
              </ConfirmButton>
              <EndGameButton onConfirm={onEndGame} />
            </div>
          ) : (
            <div
              className="kit-playing-card taboo-round__card"
              aria-live="polite"
              aria-atomic="true"
              lang={card.language}
            >
              <p className="taboo-round__difficulty" data-difficulty={card.difficulty}>
                {t(`tabooSetup.difficulties.${card.difficulty}`)}
              </p>
              <h2 key={card.id}>{card.term}</h2>
              <TabooCardWords card={card} />
            </div>
          )}
        </div>
      </CardSlide>
      <TurnSidebar
        keys={keyLines}
        rows={configuration.teams.map((team, index) => ({
          active: index === teamIndex,
          id: team.id,
          name: team.name,
          value: String(state.scores[index] ?? 0),
        }))}
        title={t("tabooSidebar.points")}
      />
      <TabooTurnActions
        disabled={(outcome) => seconds === 0 || (outcome === "skipped" && skipsUsedUp)}
        hints={skipHint ? { skipped: skipHint } : {}}
        onPress={(outcome) =>
          dispatch(
            monotonicNow() >= deadline
              ? { type: "endRound", turn }
              : { type: "resolveCard", turn, cardId: card.id, outcome },
          )
        }
        onTogglePause={onResume}
        paused={paused}
        skipHidden={skipsUsedUp}
      />
    </TurnScreen>
  );
}
