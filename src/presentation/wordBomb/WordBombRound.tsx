import { useTranslation } from "react-i18next";
import type { WordBombAction, WordBombPromptKind, WordBombView } from "../../app/wordBombGame";
import { Button } from "../components";
import { ActionRow, StartBar, useFocusOnShow } from "../game-kit";
import { taskParts } from "./taskParts";

interface WordBombRoundProps {
  readonly view: Exclude<WordBombView, { status: "finished" }>;
  readonly dispatch: (action: WordBombAction) => void;
}

/** The task as a card like in Taboo: its kind on top, what it asks for large in the middle. */
function TaskCard({
  prompt,
}: {
  readonly prompt: Extract<WordBombView, { status: "running" }>["prompt"];
}) {
  const { t } = useTranslation();
  const { lead, value } = taskParts(prompt.text);
  return (
    <div className="wb-stage wb-card" lang={prompt.language}>
      <p className="wb-card__lead">
        {lead ??
          t(`wordBombGame.kinds.${prompt.kind as WordBombPromptKind}`, { lng: prompt.language })}
      </p>
      <p className="wb-card__value" data-long={value.length > 10 || undefined}>
        {value}
      </p>
      <span aria-hidden="true" className="wb-symbol">
        💣
      </span>
    </div>
  );
}

/**
 * The running game: before a round (who begins), the round with the task and "Next"/"Back", and the explosion with the
 * possible objection. No remaining time is ever shown. Every button carries the round and turn of the view it belongs
 * to, so an old tap never changes a newer turn.
 */
export function WordBombRound({ view, dispatch }: WordBombRoundProps) {
  const { t } = useTranslation();
  const focus = useFocusOnShow<HTMLElement>();
  const { round } = view;

  return (
    <section
      aria-label={t("wordBombGame.round.status", { round })}
      className="wb-round kit-onepage focus-target"
      data-status={view.status}
      ref={focus}
      tabIndex={-1}
    >
      {view.status === "ready" && (
        <>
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
          <div className="wb-turn">
            <span>{t("wordBombGame.round.turnOf")}</span>
            <h2>{view.activePlayer}</h2>
          </div>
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
      {view.status === "exploded" && (
        <>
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
                  onClick={() => dispatch({ type: "confirm", round, challenge: true })}
                  variant="secondary"
                >
                  {t("wordBombGame.round.out", { player: view.challengePlayer })}
                </Button>
              )}
              <Button
                onClick={() => dispatch({ type: "confirm", round, challenge: false })}
                variant="success"
              >
                {t("wordBombGame.round.out", { player: view.activePlayer })}
              </Button>
            </ActionRow>
          </StartBar>
        </>
      )}
    </section>
  );
}
