import { useRef } from "react";
import {
  CardSlide,
  EndGameButton,
  TurnScreen,
  TurnSidebar,
  type TurnSidebarRow,
} from "../game-kit";
import { useTranslation } from "react-i18next";
import type { TabooCard } from "../../business/games/taboo/model";
import { raceActionId, type RaceActive, type RaceEvent } from "../../business/games/taboo/race";
import type { TabooOutcome } from "../../business/games/taboo/stateMachine";
import { Button, ConfirmButton } from "../components";
import { TimerHud, useStopwatch } from "../game-kit";
import { TabooCardWords } from "./TabooCardWords";
import { formatSeconds } from "./formatTime";
import { monotonicNow } from "../monotonicClock";
import { TabooTurnActions } from "./TabooTurnActions";
import { useTabooKeyLines } from "./useTabooKeyLines";

interface TabooRaceRunProps {
  active: RaceActive;
  /** The round shown at the left of the box, for example "Round 2/3". */
  roundText: string;
  /** False when no card of the same difficulty is left; skipping and wrong cards are blocked then. */
  canReplace: boolean;
  dispatch: (event: RaceEvent) => void;
  /** Gives the game up and returns to the main menu. */
  onEndGame: () => void;
  onResume: () => void;
  /** When the run is paused, and how long it was paused before, so pauses do not count. */
  pausedAt: number | undefined;
  pausedMs: number;
  /** Finds a new card for a skipped or wrong one; nothing when the cards are used up. */
  pickReplacement: (card: TabooCard) => TabooCard | undefined;
  /** The total times of all teams so far, for the side panel at the PC. */
  standings: readonly TurnSidebarRow[];
  startedAt: number;
  target: number;
  teamName: string;
}

/** One run of the mode "Auf Zeit": explain the cards one after another, the clock counts up. */
export function TabooRaceRun({
  active,
  canReplace,
  dispatch,
  onEndGame,
  onResume,
  pausedAt,
  pausedMs,
  pickReplacement,
  roundText,
  standings,
  startedAt,
  target,
  teamName,
}: TabooRaceRunProps) {
  const { t, i18n } = useTranslation();
  const keyLines = useTabooKeyLines(pausedAt !== undefined);
  const paused = pausedAt !== undefined;
  const card = active.cards[active.solved];
  const actionId = raceActionId(active);
  const readClock = useRef(monotonicNow);
  const totalMs = useStopwatch({ pausedAt, pausedMs, startedAt });

  if (!card) return null;

  function answer(outcome: TabooOutcome) {
    const elapsedMs = readClock.current() - startedAt - pausedMs;
    if (outcome === "correct") {
      dispatch({ type: "answerCard", actionId, outcome, elapsedMs });
      return;
    }
    const replacement = card ? pickReplacement(card) : undefined;
    if (!replacement) return;
    dispatch({ type: "answerCard", actionId, outcome, elapsedMs, replacement });
  }

  const time = formatSeconds(totalMs, i18n.language);

  return (
    <TurnScreen
      className="taboo-round taboo-round--running taboo-round--with-sidebar"
      label={t("tabooRace.run")}
    >
      <TimerHud
        fraction={active.solved / target}
        meta={roundText}
        remainingSeconds={Number.POSITIVE_INFINITY}
        time={time}
        timerLabel={t("tabooRace.timer", { time })}
        title={teamName}
      />
      <CardSlide cardKey={card.id} fades>
        <div className="kit-card-room">
          {paused ? (
            <div className="kit-playing-card taboo-round__card taboo-round__card--paused">
              <h2>{t("tabooRound.paused")}</h2>
              <p>{t("tabooRound.pausedHint")}</p>
              <Button variant="success" onClick={onResume}>
                {t("navigation.resume")}
              </Button>
              <ConfirmButton
                armedLabel={t("tabooRace.restartRunConfirm")}
                idleLabel={t("tabooRace.restartRun")}
                onConfirm={() => dispatch({ type: "restartRun", actionId })}
              >
                {t("tabooRace.restartRun")}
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
      <TurnSidebar keys={keyLines} rows={standings} title={t("tabooSidebar.times")} />
      <TabooTurnActions
        disabled={(outcome) => outcome !== "correct" && !canReplace}
        hints={{ skipped: t("tabooRound.skipOnce") }}
        onPress={answer}
        onTogglePause={onResume}
        paused={paused}
        skipHidden={active.skipUsed}
      />
    </TurnScreen>
  );
}
