import type { TFunction } from "i18next";
import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { WerewolfSymbol } from "./symbols/WerewolfSymbol";
import type { WerewolfSession } from "../../business/games/werewolf/session";
import {
  PlayersSidebar,
  StartBar,
  StepNav,
  TurnScreen,
  TurnSidebar,
  useIsDesktop,
  PhaseVeil,
} from "../game-kit";
import { isDayStep, type GuideView } from "../../business/games/werewolf/narratorGuide";
import { describeRoleStep } from "../../business/games/werewolf/roleStep";
import {
  currentWerewolfRole,
  werewolfDrunkReveal,
} from "../../business/games/werewolf/stateMachine";
import { GuideBox } from "./GuideBox";
import { WerewolfEndScreen } from "./WerewolfEndScreen";
import { NarratorBar } from "./NarratorBar";
import { NarratorCard, type VoteProps } from "./NarratorCard";
import { PlayerRows } from "./PlayerRows";
import { variantOfRole } from "./roleAbilities";
import { TrueRoleWindow } from "./TrueRoleWindow";
import { useNarratorGuide } from "./useNarratorGuide";
import { useNarratorCues } from "./useNarratorCues";
import { RoleSeenContext } from "./roleSeen";

interface NarratorViewProps {
  /** Deals a new game with the same players and settings, from the final screen. */
  readonly onPlayAgain: () => void;
  readonly session: WerewolfSession;
  /** Saves the game and the checkpoints of the narrator after every change. */
  readonly onSession: (next: WerewolfSession, trail: unknown) => void;
  /** The checkpoints saved with the game: after a reload the narrator finds every step and choice again. */
  readonly trail?: unknown;
  /** Leaves the game (after the narrator confirmed). */
  readonly onEnd: () => void;
  /** Opens the rules of the game. */
  readonly onRules: () => void;
  /** An experienced narrator only enters the decisions: the other tasks of the script are done by themselves. */
  readonly experienced?: boolean;
}

/**
 * The narrator view: the upper box shows who is awake (hidden until the narrator taps the lower box), the lower box
 * leads through the night. At the bottom only "Back" and "Next": back is exactly one step, next only where the
 * step is complete.
 */
/** What the box next to the check says while the votes are entered: who has the majority, a tie, or the result about one person. */
function voteLeaderText(view: GuideView, t: TFunction, byResult = false): string {
  const { state } = view;
  if (state.status !== "vote") return "";
  if (byResult) return voteResultText(view, t);
  const second = view.voteBonus?.chosen ?? null;
  const votesOf = (name: string) => (view.voteCounts[name] ?? 0) + (second === name ? 1 : 0);
  if (state.candidates.length === 1) {
    const name = state.candidates[0]!;
    // As many yes as no votes: the vote is held once more; a second tie leaves him in the game.
    if (votesOf(name) === view.voteTieAt)
      return t(
        state.round === 2
          ? "werewolfNarrator.guide.vote.tieSingleAgain"
          : "werewolfNarrator.guide.vote.tieSingle",
        { name },
      );
    return t(
      votesOf(name) >= view.voteNeeded
        ? "werewolfNarrator.guide.vote.leaves"
        : "werewolfNarrator.guide.vote.stays",
      { name },
    );
  }
  const most = Math.max(...state.candidates.map(votesOf));
  if (most === 0) return t("werewolfNarrator.guide.vote.noVotes");
  const leaders = state.candidates.filter((name) => votesOf(name) === most);
  if (leaders.length === 1) return t("werewolfNarrator.guide.vote.leader", { name: leaders[0] });
  return t(
    state.round === 2 ? "werewolfNarrator.guide.vote.tieAgain" : "werewolfNarrator.guide.vote.tie",
    { names: leaders.join(", ") },
  );
}

/** The vote without numbers: what the narrator tapped, in words (nothing tapped yet: the question stays open). */
function voteResultText(view: GuideView, t: TFunction): string {
  const { state, voteOutcome } = view;
  if (state.status !== "vote") return "";
  if (voteOutcome === null) return t("werewolfNarrator.guide.vote.resultNone");
  if (voteOutcome === "leaves")
    return t("werewolfNarrator.guide.vote.leaves", { name: state.candidates[0] });
  if (voteOutcome === "stays")
    return t("werewolfNarrator.guide.vote.stays", { name: state.candidates[0] });
  if (voteOutcome === "tie")
    return t(
      state.round === 2
        ? "werewolfNarrator.guide.vote.tieSingleAgain"
        : "werewolfNarrator.guide.vote.tieSingle",
      { name: state.candidates[0] },
    );
  if (voteOutcome.length === 1)
    return t("werewolfNarrator.guide.vote.leader", { name: voteOutcome[0] });
  return t(
    state.round === 2 ? "werewolfNarrator.guide.vote.tieAgain" : "werewolfNarrator.guide.vote.tie",
    { names: voteOutcome.join(", ") },
  );
}

/** The vote without numbers ends in a tie that is held once more (the first time). */
function resultTies(view: GuideView): boolean {
  const { state, voteOutcome } = view;
  if (state.status !== "vote" || state.round !== 1 || voteOutcome === null) return false;
  return voteOutcome === "tie" || (Array.isArray(voteOutcome) && voteOutcome.length > 1);
}

/** The buttons of the vote without numbers: one nominated person (leaves, stays, tie) or the people with the most votes. */
function voteResultOf(
  view: GuideView,
  t: TFunction,
  guide: ReturnType<typeof useNarratorGuide>,
): NonNullable<VoteProps["result"]> {
  const { state, voteOutcome } = view;
  const candidates = state.status === "vote" ? state.candidates : [];
  if (candidates.length === 1) {
    return {
      options: [
        { key: "leaves", label: t("werewolfNarrator.guide.vote.resultLeaves") },
        { key: "stays", label: t("werewolfNarrator.guide.vote.resultStays") },
        ...(view.voteTieAt !== null
          ? [{ key: "tie", label: t("werewolfNarrator.guide.vote.resultTie") }]
          : []),
      ],
      selected: typeof voteOutcome === "string" ? [voteOutcome] : [],
      onChoose: (key) => guide.result(key as "leaves" | "stays" | "tie"),
    };
  }
  return {
    question: t("werewolfNarrator.guide.vote.resultQuestion"),
    options: candidates.map((name) => ({ key: name, label: name })),
    selected: Array.isArray(voteOutcome) ? (voteOutcome as readonly string[]) : [],
    disabled: candidates.filter((name) => !view.voteLeaderChoices.includes(name)),
    onChoose: guide.leader,
  };
}

/** The heading of the upper box at the day: it says what the narrator is doing now (and changes with the step). */
function dayHeading(view: GuideView, t: TFunction): string {
  if (view.selection.ability !== null) return t("werewolfNarrator.guide.day.headingNominate");
  if (view.sleeping || view.progress >= 1) return t("werewolfNarrator.guide.day.headingEnd");
  if (view.votedToday) return t("werewolfNarrator.guide.day.headingVoted");
  return t("werewolfNarrator.guide.day.headingStart");
}

/** The vote ends in a tie that is held once more (the first time): the check turns into the sign for "vote again". */
function voteTies(view: GuideView): boolean {
  const { state } = view;
  if (state.status !== "vote" || state.round !== 1 || !view.canContinue) return false;
  const second = view.voteBonus?.chosen ?? null;
  const votesOf = (name: string) => (view.voteCounts[name] ?? 0) + (second === name ? 1 : 0);
  if (state.candidates.length === 1) return votesOf(state.candidates[0]!) === view.voteTieAt;
  const most = Math.max(...state.candidates.map(votesOf));
  return most > 0 && state.candidates.filter((name) => votesOf(name) === most).length > 1;
}

/** One nominated person: what a number of yes votes means, as the rows of a small table (stays, tie, leaves). */
function voteLegend(view: GuideView, t: TFunction): VoteProps["legend"] {
  if (view.state.status !== "vote" || view.state.candidates.length !== 1) return undefined;
  const most = view.voteTotal;
  const needed = view.voteNeeded;
  const tie = view.voteTieAt;
  const range = (from: number, to: number) =>
    from === to
      ? String(from)
      : from === 0
        ? t("werewolfNarrator.guide.vote.legend.upTo", { count: to })
        : to === most
          ? t("werewolfNarrator.guide.vote.legend.from", { count: from })
          : from + "–" + to;
  const stays = tie === null ? needed - 1 : tie - 1;
  const rows: { range: string; result: string; kind: "leaves" | "stays" | "tie" }[] = [];
  if (stays >= 0)
    rows.push({
      kind: "stays",
      range: range(0, stays),
      result: t("werewolfNarrator.guide.vote.legend.stays"),
    });
  if (tie !== null)
    rows.push({
      kind: "tie",
      range: String(tie),
      result: t("werewolfNarrator.guide.vote.legend.tie"),
    });
  if (needed <= most)
    rows.push({
      kind: "leaves",
      range: range(needed, most),
      result: t("werewolfNarrator.guide.vote.legend.leaves"),
    });
  return {
    heading: [
      t("werewolfNarrator.guide.vote.legend.yes"),
      t("werewolfNarrator.guide.vote.legend.result"),
    ],
    rows,
  };
}

export function NarratorView({
  onPlayAgain,
  session,
  trail,
  onSession,
  onEnd,
  onRules,
  experienced = false,
}: NarratorViewProps) {
  const { t } = useTranslation();
  const desktop = useIsDesktop();
  const guide = useNarratorGuide(session, onSession, trail, experienced);
  const { view } = guide;
  // The choices of this night that are made, also before the game has taken them over (as the overview shows them).
  const after = view.overviewState;
  // These roles are heard as soon as their choice is confirmed, not only when they are asleep again.
  const called = view.card?.role;
  const confirmed =
    view.phase === "outro" || (view.selection.ability === null && view.selection.picks.length > 0);
  // The drunk: the window with the card of his true role (the narrator shows it to him).
  const [revealOpen, setRevealOpen] = useState(false);
  const { veil, closeVeil } = useNarratorCues(view.state, {
    waiting: view.phase === "ready",
    called: view.state.status === "drunkReveal" ? "drunk" : view.card?.role,
    position: guide.position,
    decided: [
      // Cupid chooses only in the first night; the lovers stay for the whole game.
      ...(view.state.night === 1 && after.lovers ? (["cupid"] as const) : []),
      ...(after.protectedNight === view.state.night ? (["bodyguard"] as const) : []),
      ...(after.hostNight === view.state.night ? (["nightGuest"] as const) : []),
      // Not from the victim: a protected one would stay silent and give the protection away.
      ...(view.card?.role === "wolf" && view.phase === "outro" ? (["wolf"] as const) : []),
      // The drunk has seen his true role.
      ...(view.state.status === "drunkReveal" && view.phase === "outro"
        ? (["drunk"] as const)
        : []),
      ...(confirmed &&
      (called === "seer" || called === "apprenticeSeer" || called === "spellcaster")
        ? [called]
        : []),
      // A call for show has nobody to choose: the narrator skips, and the door is heard at that tap as at a real one.
      ...(view.card?.cover === true &&
      view.phase === "outro" &&
      (called === "bodyguard" || called === "nightGuest")
        ? [called]
        : []),
    ],
    // The cauldron and the magic last until the next role is up, the keys only until the amulet's way is decided.
    loop:
      view.state.status === "drunkReveal"
        ? // The bottles clink from his waking until the narrator confirms the box; closing the card is not enough.
          view.phase !== "outro"
          ? "bottles"
          : null
        : called === "witch"
          ? "brew"
          : called === "magician"
            ? "magic"
            : called === "amuletPass" && view.phase !== "outro"
              ? "keys"
              : null,
    shot: view.card?.role === "hunter" && view.phase === "outro" && view.selection.picks.length > 0,
    // Already known from the preview of the step: the hunter, the one he hits and a partner of that one.
    shotDead: 1 + (after.shotDeaths?.length ?? 0),
  });
  // The players who have turned their card over: the deal goes on only for them, also after stepping back.
  const [seenRoles, setSeenRoles] = useState<readonly string[]>([]);
  const markSeen = useCallback((player: string) => {
    setSeenRoles((seen) => (seen.includes(player) ? seen : [...seen, player]));
  }, []);
  const drunk = view.state.status === "drunkReveal" ? werewolfDrunkReveal(view.state) : null;
  // The witch is asked only when the script has got there: first the victim is shown (the check of her first box).
  const witchWaiting =
    view.phase === "act" && view.question === "heal" && view.progress < 1 && !view.card?.cover;
  // The day: once "no vote" is chosen the day can end (and the options are used).
  const dayDecided = view.state.status === "day" && (view.progress >= 1 || view.votedToday);
  // The button "skip" stays where it is (the controls do not jump); it is switched off when it does not apply: after the
  // step was left, or while a choice is made. A button that is switched off never has the blue frame.
  const skipDisabled =
    // The ability was used and the result is shown (the investigator): the button stays, but does not apply any more.
    describeRoleStep(view.state).kind === "result" ||
    witchWaiting ||
    dayDecided ||
    view.phase === "outro" ||
    view.selection.ability !== null ||
    (view.question === null && (view.selection.picks.length > 0 || view.selection.heal));
  // The button ends the day: it stays off during the nomination (a list is open) and the vote.
  const nextFree =
    view.canNext &&
    view.state.status !== "vote" &&
    !(view.state.status === "day" && view.selection.ability !== null);
  // The yellow notes of the vote (also shown at the result): what the narrator has to keep in mind.
  // The notes that are always there come first (they never move); what only matters at the vote (the village idiot, the
  // mayor) is added below them.
  const voteHints: string[] = [
    ...(view.notes.silenced
      ? [t("werewolfNarrator.guide.silenced", { name: view.notes.silenced })]
      : []),
    ...(view.notes.tanner
      ? [t("werewolfNarrator.guide.tannerVote", { name: view.notes.tanner })]
      : []),
    ...(view.notes.wounded.length > 0
      ? [t("werewolfNarrator.guide.wounded", { names: view.notes.wounded.join(", ") })]
      : []),
    ...Object.entries(view.voterNotes).map(([name, note]) =>
      t(`werewolfNarrator.guide.vote.hint.${note}`, { name }),
    ),
  ];
  // The vote: the upper box shows the votes, the lower box is where they are entered.
  const votes: VoteProps | undefined =
    view.state.status === "vote"
      ? {
          // Without numbers the narrator has to tap a result first (no tap is not "nobody voted yes").
          canConfirm: view.canContinue && (!experienced || view.voteOutcome !== null),
          leader: voteLeaderText(view, t, experienced),
          tie: experienced ? resultTies(view) : voteTies(view),
          ...(voteLegend(view, t) ? { legend: voteLegend(view, t)! } : {}),
          ...(experienced ? { result: voteResultOf(view, t, guide) } : {}),
          max: view.voteMax,
          complete: experienced
            ? view.canContinue && view.voteOutcome !== null
            : view.voteNeeded > 0
              ? view.voteSum >= view.voteNeeded
              : view.voteSum === view.voteTotal,
          counts: view.voteCounts,
          summary:
            view.voteNeeded > 0
              ? t("werewolfNarrator.guide.vote.yes", {
                  needed: view.voteNeeded,
                  sum: view.voteSum,
                })
              : t("werewolfNarrator.guide.vote.sum", {
                  sum: view.voteSum,
                  total: view.voteTotal,
                }),
          ...(view.voteBonus && !experienced
            ? {
                bonus: {
                  chosen: view.voteBonus.chosen,
                  choices: view.voteBonus.choices,
                  label: t("werewolfNarrator.guide.vote.bonus", {
                    name: view.voteBonus.mayor,
                  }),
                  mayor: view.voteBonus.mayor,
                  noLabel: t("werewolfNarrator.guide.vote.no"),
                  prefix: t("werewolfNarrator.guide.vote.bonusPrefix"),
                  onChoose: guide.bonus,
                  yesLabel: t("werewolfNarrator.guide.vote.yesLabel"),
                  yesNo: view.state.candidates.length === 1,
                },
              }
            : {}),
          heading: t("werewolfNarrator.guide.vote.heading"),
          hints: voteHints,
          onCancel: guide.goBack,
          onConfirm: guide.continueGuide,
          names: view.state.candidates,
          onCount: guide.count,
          ...(view.state.candidates.length === 1
            ? { yesLabel: t("werewolfNarrator.guide.vote.yesLabel") }
            : {}),
          sum: view.voteSum,
          total: view.voteTotal,
        }
      : undefined;
  // The end of the game is the result page of every game (no bar of the narrator any more).
  const holder = view.state.status === "roles" ? currentWerewolfRole(view.state)?.name : undefined;
  const unseen = holder !== undefined && !seenRoles.includes(holder);
  if (view.state.status === "finished")
    return (
      <WerewolfEndScreen
        canGoBack={view.canGoBack}
        onBack={guide.goBack}
        onMainMenu={onEnd}
        onPlayAgain={onPlayAgain}
        state={view.state}
      />
    );
  return (
    <TurnScreen
      className="ww-night"
      data-time={isDayStep(view.state) ? "day" : "night"}
      label={t("werewolfNarrator.view")}
      sidebar={
        // At the PC all players with their roles stand beside the script (private to the narrator); while the roles
        // are dealt only the names show, the person holding the device marked. On a phone the overview is the window
        // behind the button in the bar.
        !desktop ? undefined : view.state.status === "roles" || view.phase === "ready" ? (
          <PlayersSidebar
            active={
              view.state.status === "roles" ? (currentWerewolfRole(view.state)?.name ?? null) : null
            }
            players={view.state.players.map((player) => player.name)}
          />
        ) : (
          <TurnSidebar title={t("werewolfNarrator.bar.overview")}>
            <PlayerRows
              announce={view.overviewState === undefined || view.overviewState === view.state}
              state={view.overviewState ?? view.state}
            />
          </TurnSidebar>
        )
      }
    >
      {veil && (
        <PhaseVeil
          // Before the first night the narrator tells everybody to fall asleep.
          announcement={
            veil.time === "night" && view.state.night === 1
              ? t("werewolfNarrator.guide.day.villageSleeps")
              : undefined
          }
          key={`${veil.phase} ${veil.role ?? ""}`}
          onDone={closeVeil}
          restSign={<WerewolfSymbol id="asleep" size={64} />}
          time={veil.time}
        />
      )}
      <NarratorBar
        day={isDayStep(view.state)}
        dealing={view.phase === "ready"}
        onClose={onEnd}
        onRules={onRules}
        overviewState={view.overviewState}
        state={view.state}
      />
      <RoleSeenContext value={markSeen}>
        <div
          className="ww-night__stage"
          data-layout={view.card ? (view.phase === "intro" ? "intro" : "act") : "plain"}
        >
          {view.card &&
            (view.phase === "intro" ? (
              <div aria-hidden="true" className="ww-role-card ww-role-card--hidden">
                <WerewolfSymbol id="asleep" size={56} />
              </div>
            ) : (
              <NarratorCard
                card={view.card}
                pressed={[
                  ...(view.selection.ability ? [view.selection.ability] : []),
                  // Cupid: the ability stays marked once the lovers are confirmed.
                  ...(view.bondDone ? (["bond"] as const) : []),
                  // The ability that led to the result stays marked.
                  ...(describeRoleStep(view.state).result
                    ? [describeRoleStep(view.state).result!.ability]
                    : []),
                  ...(view.selection.heal ? (["heal"] as const) : []),
                  // A potion or spell whose people were chosen stays marked after its list was closed.
                  ...(view.selection.ability === null && view.selection.picks.length > 0
                    ? view.potionRole === "magician"
                      ? (["kill"] as const)
                      : []
                    : []),
                ]}
                next={
                  view.phase === "act" &&
                  // Only a step with a decision of the role frames its abilities (not the result of the seer or the
                  // investigator, where the ability is only shown as done).
                  (describeRoleStep(view.state).kind === "choose" ||
                    describeRoleStep(view.state).kind === "day") &&
                  view.selection.ability === null &&
                  view.selection.picks.length === 0 &&
                  !view.selection.heal &&
                  // The day: nothing to frame once "no vote" is chosen (the next button is the next step).
                  !dayDecided
                }
                // The witch is asked one question at a time: all options stay in the box, only the ones of the question
                // are framed and can be used.
                asked={
                  view.question === null || view.phase !== "act"
                    ? null
                    : view.potionRole === "magician"
                      ? // First question: the healing spell or a death spell; second question: a death spell.
                        view.question === "heal"
                        ? ["heal", "kill"]
                        : ["kill"]
                      : [view.question]
                }
                settled={view.phase === "outro"}
                // The spells of the magician chosen in this step (the healing spell and every person to kill).
                spellsUsed={view.spellsUsed}
                // Once the narrator has decided (an ability or skip), everything is switched off; "back" opens it again.
                // Cupid: once the lovers are chosen (confirmed) the ability is done; "undo" frees it again.
                {...(votes ? { votes } : {})}
                {...(drunk
                  ? {
                      reveal: {
                        label: t("werewolfNarrator.guide.trueRole.show"),
                        onOpen: () => setRevealOpen(true),
                        settled: view.phase === "outro",
                        shown: view.progress >= 1,
                      },
                    }
                  : {})}
                {...(view.state.status === "day"
                  ? { heading: dayHeading(view, t), notes: voteHints }
                  : {})}
                locked={
                  view.phase === "outro" ||
                  view.bondDone ||
                  // The seer and the investigator have chosen: the result is shown, the ability is decided (the undo button of
                  // the first box of the script takes the choice back).
                  describeRoleStep(view.state).kind === "result" ||
                  // The day: "no vote" is chosen, the vote cannot be used until the reset takes it back.
                  dayDecided
                }
                // The witch: the abilities wait until the narrator has shown the victim (the check of the first box).
                waiting={witchWaiting}
                skip={
                  (view.phase === "act" || view.phase === "outro") &&
                  // The investigator may skip; after he used the ability (the result) the button stays where it was.
                  (describeRoleStep(view.state).skippable ||
                    view.state.status === "investigation" ||
                    view.state.status === "amuletPass")
                    ? {
                        // The holder of the amulet who has to pass it on: "keep" stands there, but cannot be chosen.
                        disabled:
                          skipDisabled ||
                          (view.state.status === "amuletPass" && view.state.amulet.mustPass),
                        framed:
                          !skipDisabled &&
                          (view.state.status === "day"
                            ? // "No vote" is an option to choose: framed until it is chosen (or a list is open).
                              view.phase === "act"
                            : !witchWaiting &&
                              view.phase === "act" &&
                              (view.question !== null
                                ? view.selection.ability === null
                                : view.canContinue)),
                        ...(describeRoleStep(view.state).skip.label === "skip"
                          ? {}
                          : {
                              label: t(
                                describeRoleStep(view.state).skip.label === "keep"
                                  ? "werewolfNarrator.guide.keep"
                                  : "werewolfNarrator.guide.noVote",
                              ),
                            }),
                        onSkip:
                          view.question !== null
                            ? () => guide.answer("skip")
                            : view.state.status === "day"
                              ? guide.noVote
                              : guide.continueGuide,
                      }
                    : undefined
                }
                onAbility={guide.ability}
              />
            ))}
          <GuideBox
            experienced={experienced}
            votes={votes}
            onChoose={guide.choose}
            onCloseAbility={guide.closeAbility}
            onContinue={guide.continueGuide}
            onCheck={guide.check}
            onReopen={guide.reopen}
            onUndoQuestion={guide.undoQuestion}
            onUndo={guide.undo}
            onUnchoose={guide.unchoose}
            view={view}
          />
        </div>
      </RoleSeenContext>
      {revealOpen && drunk && (
        <TrueRoleWindow
          amulet={view.state.amulet?.holder === drunk.name}
          mayor={view.state.settings.mayor}
          name={drunk.name}
          onClose={() => {
            guide.roleShown();
            setRevealOpen(false);
          }}
          role={drunk.role}
          variant={variantOfRole(drunk.role, view.state.settings)}
        />
      )}
      <StartBar>
        <StepNav
          back={{
            disabled: !view.canGoBack,
            label: t("werewolfNarrator.guide.back"),
            onClick: guide.goBack,
          }}
          className="ww-nav"
          next={{
            disabled: !nextFree || unseen,
            label:
              view.nextKind === "next"
                ? t("werewolfNarrator.guide.next")
                : t(`werewolfNarrator.guide.nextKind.${view.nextKind}`),
            onClick: view.nextKind === "finish" ? onEnd : guide.continueGuide,
            // The vote is confirmed with the check mark (like every list of people): the button "next" waits.
            ready: nextFree && !unseen && (view.phase !== "act" || view.sleeping),
          }}
        />
      </StartBar>
    </TurnScreen>
  );
}
