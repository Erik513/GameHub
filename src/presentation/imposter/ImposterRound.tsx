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
  onLeave,
}: {
  readonly view: ImposterView;
  readonly dispatch: Dispatch;
  readonly onLeave: () => void;
}) {
  switch (view.status) {
    case "roles":
      return <Roles dispatch={dispatch} key={view.player} view={view} />;
    case "hints":
      return <Hints dispatch={dispatch} key={view.round} view={view} />;
    case "vote":
      // A new voter starts without the choice of the one before.
      return (
        <Vote dispatch={dispatch} key={`${view.kind}-${view.mode}-${view.voter}`} view={view} />
      );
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
}: {
  readonly view: ViewOf<"roles">;
  readonly dispatch: Dispatch;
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
            disabled: !view.canGoBack,
            label: t("imposterGame.roles.back"),
            onClick: () => dispatch({ type: "roleBack", player }),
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
  const tied = view.lastVote?.kind === "early" && round === 2;
  return (
    <Screen label={t("imposterGame.phase.hints")}>
      <TurnBox
        label={t("imposterGame.hints.round", { round })}
        name={t("imposterGame.hints.task")}
      />
      {tied && <p className="im-note">{t("imposterGame.hints.tied")}</p>}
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
            onClick={() => dispatch({ type: "vote", round })}
            variant={view.canContinue ? "secondary" : "success"}
          >
            {t("imposterGame.hints.vote")}
          </Button>
          {view.canContinue && (
            <Button onClick={() => dispatch({ type: "continue", round })} variant="success">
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
  const [chosen, setChosen] = useState<readonly string[]>([]);
  const { kind, mode, voter, candidates } = view;
  const secret = mode === "secret";

  function toggle(candidate: string) {
    setChosen((current) =>
      current.includes(candidate)
        ? current.filter((name) => name !== candidate)
        : // A secret vote is for one person; at the table a tie has several leaders.
          secret
          ? [candidate]
          : [...current, candidate],
    );
  }

  function confirm() {
    const [first] = chosen;
    if (first === undefined) return;
    dispatch(
      voter !== null
        ? { type: "ballot", kind, voter, candidate: first }
        : { type: "tableResult", kind, leaders: chosen },
    );
  }

  if (mode === null) {
    return (
      <Screen label={t("imposterGame.phase.vote")}>
        <TurnBox
          label={t(kind === "runoff" ? "imposterGame.vote.runoff" : "imposterGame.phase.vote")}
          name={t("imposterGame.vote.how")}
        />
        <div className="im-modes">
          {(["table", "secret"] as const).map((option) => (
            <button
              className="im-mode"
              key={option}
              onClick={() => dispatch({ type: "voteMode", kind, mode: option })}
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
          <Button
            disabled={!view.canGoBack}
            onClick={() => dispatch({ type: "voteBack", kind, voter })}
            variant="secondary"
          >
            {t("imposterGame.roles.back")}
          </Button>
        </StartBar>
      </Screen>
    );
  }

  return (
    <Screen label={t("imposterGame.phase.vote")}>
      <TurnBox
        label={t(
          kind === "runoff"
            ? "imposterGame.vote.runoff"
            : secret
              ? "imposterGame.vote.secret"
              : "imposterGame.vote.table",
        )}
        name={voter ?? t("imposterGame.vote.point")}
      />
      <div className="im-box">
        <p className="im-label">
          {t(secret ? "imposterGame.vote.who" : "imposterGame.vote.leaders")}
        </p>
        <div className="kit-choice-grid kit-choice-grid--categories">
          {candidates.map((candidate) => (
            <ChoiceTile
              checked={chosen.includes(candidate)}
              key={candidate}
              onChange={() => toggle(candidate)}
            >
              {candidate}
            </ChoiceTile>
          ))}
        </div>
      </div>
      <StartBar>
        <StepNav
          back={{
            disabled: !view.canGoBack,
            label: t("imposterGame.roles.back"),
            onClick: () => dispatch({ type: "voteBack", kind, voter }),
          }}
          next={{
            disabled: chosen.length === 0,
            label: t(secret ? "imposterGame.vote.cast" : "imposterGame.vote.confirm"),
            onClick: confirm,
            ready: chosen.length > 0,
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
      <TurnBox label={t("imposterGame.guess.found")} name={view.imposter} />
      <div className="im-box im-box--center">
        <p>{t("imposterGame.guess.task")}</p>
      </div>
      <StartBar>
        <ActionRow>
          <Button onClick={() => dispatch({ type: "guess", correct: false })} variant="secondary">
            {t("imposterGame.guess.wrong")}
          </Button>
          <Button onClick={() => dispatch({ type: "guess", correct: true })} variant="success">
            {t("imposterGame.guess.right")}
          </Button>
        </ActionRow>
      </StartBar>
    </Screen>
  );
}
