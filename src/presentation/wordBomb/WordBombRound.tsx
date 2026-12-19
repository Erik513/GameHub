import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { WordBombAction, WordBombView } from "../../app/wordBombGame";
import { Button } from "../components";
import { ActionRow, Burst, PlayersSidebar, StartBar, TurnBox, TurnScreen } from "../game-kit";
import { TaskCard } from "./TaskCard";

/** After the explosion the buttons wait this long, so a tap on "Next" that came too late decides nothing. */
const explosionLockMs = 2500;

interface WordBombRoundProps {
  readonly view: Exclude<WordBombView, { status: "finished" }>;
  readonly dispatch: (action: WordBombAction) => void;
}

/**
 * The running game: before a round (who begins), the round with the task and "Next"/"Back", and the explosion with the
 * possible objection. No remaining time is ever shown. Every button carries the round and turn of the view it belongs
 * to, so an old tap never changes a newer turn.
 */
export function WordBombRound({ view, dispatch }: WordBombRoundProps) {
  const { t } = useTranslation();
  const { round } = view;

  return (
    <TurnScreen
      className="wb-round"
      data-status={view.status}
      label={t("wordBombGame.round.status", { round })}
      sidebar={<PlayersSidebar active={view.activePlayer} players={view.players} />}
    >
      {view.status === "ready" && (
        <>
          <TurnBox
            label={t("wordBombGame.round.turnOf")}
            name={view.activePlayer}
            round={t("wordBombGame.round.status", { round })}
          />
          <div className="wb-stage">
            {view.lastElimination && (
              <p className="wb-muted">
                {t("wordBombGame.round.eliminated", { player: view.lastElimination.player })}
              </p>
            )}
            <h2 className="wb-big">
              {t("wordBombGame.round.starts", { player: view.activePlayer })}
            </h2>
            <p className="wb-muted">{t("wordBombGame.round.hint")}</p>
          </div>
          <StartBar>
            <Button onClick={() => dispatch({ type: "start", round })} variant="success">
              {t("wordBombGame.round.start")}
            </Button>
          </StartBar>
        </>
      )}
      {view.status === "running" && (
        <>
          <TurnBox
            label={t("wordBombGame.round.turnOf")}
            name={view.activePlayer}
            round={t("wordBombGame.round.status", { round: view.round })}
          />
          <TaskCard prompt={view.prompt} />
          <StartBar>
            <ActionRow>
              <Button
                className="wb-hand"
                disabled={!view.canUndo}
                onClick={() => dispatch({ type: "undo", round, turn: view.turn })}
                variant="secondary"
              >
                {t("wordBombGame.round.undo")}
                <small>{view.previousPlayer ?? "–"}</small>
              </Button>
              <Button
                className="wb-hand"
                onClick={() => dispatch({ type: "pass", round, turn: view.turn })}
                variant="success"
              >
                {t("wordBombGame.round.pass")}
                <small>{view.nextPlayer}</small>
              </Button>
            </ActionRow>
          </StartBar>
        </>
      )}
      {view.status === "exploded" && <Explosion dispatch={dispatch} view={view} />}
    </TurnScreen>
  );
}

/** The explosion: small bombs fly from the middle to all sides and, after a short lock, the one who is out is chosen. */
function Explosion({
  view,
  dispatch,
}: {
  readonly view: Extract<WordBombView, { status: "exploded" }>;
  readonly dispatch: (action: WordBombAction) => void;
}) {
  const { t } = useTranslation();
  const { round } = view;
  const [locked, setLocked] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLocked(false), explosionLockMs);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <Burst symbol="💣" />
      <div className="wb-stage" role="alert">
        <span aria-hidden="true" className="wb-symbol wb-symbol--boom">
          💥
        </span>
        <h2 className="wb-big">{t("wordBombGame.round.boom")}</h2>
        <p>{t("wordBombGame.round.wasActive", { player: view.activePlayer })}</p>
        {view.challengePlayer !== null && (
          <p className="wb-muted wb-note">
            {t("wordBombGame.round.challenge", { player: view.challengePlayer })}
          </p>
        )}
      </div>
      <StartBar>
        <ActionRow>
          {view.challengePlayer !== null && (
            <Button
              disabled={locked}
              onClick={() => dispatch({ type: "confirm", round, challenge: true })}
              variant="secondary"
            >
              {t("wordBombGame.round.out", { player: view.challengePlayer })}
            </Button>
          )}
          <Button
            disabled={locked}
            onClick={() => dispatch({ type: "confirm", round, challenge: false })}
            variant="success"
          >
            {t("wordBombGame.round.out", { player: view.activePlayer })}
          </Button>
        </ActionRow>
      </StartBar>
    </>
  );
}
