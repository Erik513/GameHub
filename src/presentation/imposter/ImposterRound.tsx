import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { ImposterAction, ImposterView } from "../../app/imposterGame";
import { Button } from "../components";
import {
  ActionRow,
  ChoiceTile,
  RevealCard,
  StartBar,
  StepNav,
  TurnBox,
  useFocusOnShow,
} from "../game-kit";
import { ImposterEnd } from "./ImposterEnd";

type Dispatch = (action: ImposterAction) => void;
type ViewOf<S> = Extract<ImposterView, { status: S }>;

/** The running game, one screen per phase: the secret cards, the rounds of clues, the vote, the guess and the end. */
export function ImposterRound({
  view,
  dispatch,
  onBackToStart,
  onLeave,
}: {
  readonly view: ImposterView;
  readonly dispatch: Dispatch;
  /** Where "Back" leads from the first card, when there is a step before the cards (the word giver). */
  readonly onBackToStart?: (() => void) | undefined;
  readonly onLeave: () => void;
}) {
  switch (view.status) {
    case "roles":
      return (
        <Roles dispatch={dispatch} key={view.player} onBackToStart={onBackToStart} view={view} />
      );
    case "hints":
      return <Hints dispatch={dispatch} key={view.round} view={view} />;
    case "vote":
      // A new voter starts without the choice of the one before.
      return <Vote dispatch={dispatch} key={`${view.mode}-${view.voter}`} view={view} />;
    case "guess":
      return <Guess dispatch={dispatch} view={view} />;
    case "finished":
      return <ImposterEnd onLeave={onLeave} view={view} />;
  }
}

function Screen({ label, children }: { readonly label: string; readonly children: ReactNode }) {
  const focus = useFocusOnShow<HTMLElement>();
  return (
    <section
      aria-label={label}
      className="im-round kit-onepage focus-target"
      ref={focus}
      tabIndex={-1}
    >
      {children}
    </section>
  );
}

function Roles({
  view,
  dispatch,
  onBackToStart,
}: {
  readonly view: ViewOf<"roles">;
  readonly dispatch: Dispatch;
  readonly onBackToStart: (() => void) | undefined;
}) {
  const { t } = useTranslation();
  const { player, reveal } = view;
  const lang = view.settings.language;
  return (
    <Screen label={t("imposterGame.phase.roles")}>
      <RevealCard
        after={
          reveal === null && (
            <small className="im-deal__count">
              {t("imposterGame.roles.position", {
                current: view.position,
                total: view.players.length,
              })}
            </small>
          )
        }
        base="im-deal"
        label={player}
        onToggle={() => dispatch({ type: reveal ? "hideRole" : "revealRole", player })}
        seen={view.canContinue}
        shown={reveal !== null}
        tapLabel={t(reveal ? "imposterGame.roles.hide" : "imposterGame.roles.show")}
      >
        {reveal === null ? (
          <>
            <span aria-hidden="true" className="im-symbol">
              🕵️
            </span>
            <strong className="im-word">{player}</strong>
            <span>{t("imposterGame.roles.hint")}</span>
          </>
        ) : reveal.role === "group" ? (
          <>
            <span className="im-label">{t("imposterGame.roles.word")}</span>
            <strong className="im-word" lang={lang}>
              {reveal.word}
            </strong>
          </>
        ) : (
          <>
            <strong className="im-word im-word--imposter">
              {t("imposterGame.roles.imposter")}
            </strong>
            {reveal.clue !== null && (
              <>
                <span className="im-label">{t("imposterGame.roles.clue")}</span>
                <strong className="im-word" lang={lang}>
                  {reveal.clue}
                </strong>
              </>
            )}
          </>
        )}
      </RevealCard>
      <StartBar>
        <StepNav
          back={{
            disabled: !view.canGoBack && !onBackToStart,
            label: t("imposterGame.roles.back"),
            onClick: () =>
              view.canGoBack ? dispatch({ type: "roleBack", player }) : onBackToStart?.(),
          }}
          next={{
            disabled: !view.canContinue,
            label: t("imposterGame.roles.next"),
            onClick: () => dispatch({ type: "roleSeen", player }),
            ready: view.canContinue,
          }}
        />
      </StartBar>
    </Screen>
  );
}

function Hints({
  view,
  dispatch,
}: {
  readonly view: ViewOf<"hints">;
  readonly dispatch: Dispatch;
}) {
  const { t } = useTranslation();
  const { round, speakingOrder } = view;
  return (
    <Screen label={t("imposterGame.phase.hints")}>
      {/* Round and starter in one box, like the box above the turns of Taboo. */}
      <TurnBox
        label={t("imposterGame.hints.round", { round, total: 3 })}
        name={t("imposterGame.hints.starts", { name: speakingOrder[0] ?? "" })}
        note={t(round === 3 ? "imposterGame.hints.last" : "imposterGame.hints.task")}
        progress={{ max: 3, value: round }}
      />
      <ol className="im-list im-box">
        {speakingOrder.map((player, index) => (
          <li key={player}>
            <span className="im-list__number">{index + 1}</span>
            <strong>{player}</strong>
          </li>
        ))}
      </ol>
      <StartBar>
        <ActionRow>
          <Button
            data-next={view.canContinue ? undefined : true}
            onClick={() => dispatch({ type: "vote", round })}
            variant={view.canContinue ? "secondary" : "success"}
          >
            {t("imposterGame.hints.vote")}
          </Button>
          {view.canContinue && (
            <Button
              data-next
              onClick={() => dispatch({ type: "continue", round })}
              variant="success"
            >
              {t("imposterGame.hints.next", { round: round + 1 })}
            </Button>
          )}
        </ActionRow>
      </StartBar>
    </Screen>
  );
}

function Vote({ view, dispatch }: { readonly view: ViewOf<"vote">; readonly dispatch: Dispatch }) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<string | null>(null);
  const { round, mode, voter, candidates } = view;
  const secret = mode === "secret";

  function confirm() {
    if (chosen === null) return;
    dispatch(
      voter !== null
        ? { type: "ballot", round, voter, candidate: chosen }
        : { type: "tableResult", round, accused: chosen },
    );
  }

  if (mode === null) {
    return (
      <Screen label={t("imposterGame.phase.vote")}>
        <TurnBox label={t("imposterGame.phase.vote")} name={t("imposterGame.vote.how")} />
        <div className="im-modes">
          {(["table", "secret"] as const).map((option) => (
            <button
              className="im-mode"
              data-next
              key={option}
              onClick={() => dispatch({ type: "voteMode", round, mode: option })}
              type="button"
            >
              <span aria-hidden="true" className="im-mode__symbol">
                {option === "table" ? "👉" : "🤫"}
              </span>
              <strong>{t(`imposterGame.vote.modes.${option}`)}</strong>
              <span>{t(`imposterGame.vote.modes.${option}Hint`)}</span>
            </button>
          ))}
        </div>
        <StartBar>
          <Button onClick={() => dispatch({ type: "voteBack", round, voter })} variant="secondary">
            {t("imposterGame.roles.back")}
          </Button>
        </StartBar>
      </Screen>
    );
  }

  return (
    <Screen label={t("imposterGame.phase.vote")}>
      <TurnBox
        label={t(secret ? "imposterGame.vote.secret" : "imposterGame.vote.table")}
        name={voter ?? t("imposterGame.vote.agree")}
      />
      <div className="im-box">
        <p className="im-label">
          {t(secret ? "imposterGame.vote.who" : "imposterGame.vote.accused")}
        </p>
        <div className="kit-choice-grid kit-choice-grid--categories">
          {candidates.map((candidate) => (
            <ChoiceTile
              checked={chosen === candidate}
              key={candidate}
              onChange={() => setChosen(chosen === candidate ? null : candidate)}
            >
              {candidate}
            </ChoiceTile>
          ))}
        </div>
      </div>
      <StartBar>
        <StepNav
          back={{
            label: t("imposterGame.roles.back"),
            onClick: () => dispatch({ type: "voteBack", round, voter }),
          }}
          next={{
            disabled: chosen === null,
            label: t(secret ? "imposterGame.vote.cast" : "imposterGame.vote.confirm"),
            onClick: confirm,
            ready: chosen !== null,
          }}
        />
      </StartBar>
    </Screen>
  );
}

function Guess({
  view,
  dispatch,
}: {
  readonly view: ViewOf<"guess">;
  readonly dispatch: Dispatch;
}) {
  const { t } = useTranslation();
  return (
    <Screen label={t("imposterGame.phase.guess")}>
      <TurnBox label={t("imposterGame.guess.who")} name={view.imposter} />
      <div className="im-box im-box--center">
        <p>{t("imposterGame.guess.task")}</p>
      </div>
      <StartBar>
        <ActionRow>
          <Button
            data-next
            onClick={() => dispatch({ type: "guess", correct: false })}
            variant="danger"
          >
            {t("imposterGame.guess.wrong")}
          </Button>
          <Button
            data-next
            onClick={() => dispatch({ type: "guess", correct: true })}
            variant="success"
          >
            {t("imposterGame.guess.right")}
          </Button>
        </ActionRow>
      </StartBar>
    </Screen>
  );
}
