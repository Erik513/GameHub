import {
  transitionRace as applyRace,
  raceActionId,
  type RaceEvent as StrictRaceEvent,
  type RaceState,
} from "../business/games/taboo/race";
import {
  transitionCountdown as applyCountdown,
  type CountdownEvent as StrictCountdownEvent,
  type CountdownState,
} from "../business/games/taboo/countdown";
import {
  transitionTaboo as applyTaboo,
  type TabooEvent as StrictTabooEvent,
  type TabooState,
} from "../business/games/taboo/stateMachine";
import {
  stepTiebreak as applyTiebreak,
  tiebreakActionId,
  type TiebreakActive,
  type TiebreakEvent,
  type TiebreakPart,
} from "../business/games/taboo/tiebreak";
type WithOptionalActionId<E> = E extends { readonly actionId: string }
  ? Omit<E, "actionId"> & { readonly actionId?: string }
  : E;
export type RaceEvent = WithOptionalActionId<StrictRaceEvent>;
export type CountdownEvent = WithOptionalActionId<StrictCountdownEvent>;
export type TabooEvent = WithOptionalActionId<StrictTabooEvent>;
export type TiebreakStepEvent = WithOptionalActionId<
  Exclude<TiebreakEvent, { type: "reviseTiebreakResult" }>
>;

function onTiebreakCard<E extends { readonly type: string; readonly actionId?: string }>(
  active: TiebreakActive | undefined,
  event: E,
): E {
  const answers = event.type === "answerTiebreak" || event.type === "endTiebreakAttempt";
  return answers && active && event.actionId === undefined
    ? { ...event, actionId: tiebreakActionId(active) }
    : event;
}

export function transitionTaboo(state: TabooState, event: TabooEvent): TabooState {
  const active = state.status === "tiebreak" ? state.active : undefined;
  return applyTaboo(state, onTiebreakCard(active, event) as StrictTabooEvent);
}
export function stepTiebreak(
  context: Parameters<typeof applyTiebreak>[0],
  part: TiebreakPart,
  event: TiebreakStepEvent,
) {
  return applyTiebreak(
    context,
    part,
    onTiebreakCard(part.active, event) as Parameters<typeof applyTiebreak>[2],
  );
}
/** Supplies the current action identity for sequential rule fixtures. Replay tests use the real transitions. */
export function transitionRace(state: RaceState, event: RaceEvent): RaceState {
  const tiebreak = state.status === "tiebreak" ? state.tiebreak.active : undefined;
  return applyRace(state, {
    ...onTiebreakCard(tiebreak, event as { type: string; actionId?: string }),
    ...(state.status === "running" &&
    ("actionId" in event === false || event.actionId === undefined)
      ? { actionId: raceActionId(state.active) }
      : {}),
  } as StrictRaceEvent);
}
export function transitionCountdown(state: CountdownState, event: CountdownEvent): CountdownState {
  return applyCountdown(state, {
    ...event,
    ...(state.status === "running" &&
    ("actionId" in event === false || event.actionId === undefined)
      ? { actionId: state.active.actionId }
      : {}),
  } as StrictCountdownEvent);
}
