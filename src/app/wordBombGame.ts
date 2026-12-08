import { randomIndex } from "../business/shared/randomIndex";
import { wordBombPromptsFor } from "../data/wordBombPrompts";
import { browserWordBombRuntime, type WordBombRuntime } from "../infrastructure/wordBombRuntime";
import { wordBombPromptKinds, type WordBombSettings } from "../business/games/word-bomb/settings";
import {
  createWordBomb,
  drawFuseSeconds,
  drawPrompt,
  playedPrompts,
  transitionWordBomb,
  type Prompt,
  type WordBombEvent,
  type WordBombState,
} from "../business/games/word-bomb/stateMachine";

export type WordBombAction =
  | { readonly type: "start"; readonly round: number }
  | { readonly type: "pass" | "undo"; readonly round: number; readonly turn: number }
  | { readonly type: "confirm"; readonly round: number; readonly challenge: boolean };

export interface WordBombElimination {
  readonly player: string;
  readonly round: number;
  readonly challenged: boolean;
}

export type WordBombView = {
  readonly settings: WordBombSettings;
  readonly players: readonly string[];
  readonly round: number;
  readonly lastElimination: WordBombElimination | null;
} & (
  | { readonly status: "ready"; readonly activePlayer: string }
  | {
      readonly status: "running";
      readonly activePlayer: string;
      readonly prompt: Prompt;
      readonly turn: number;
      readonly canUndo: boolean;
      /** Who gets the bomb with "Next". */
      readonly nextPlayer: string;
      /** Who gets it back with "Back"; null while nothing can be taken back. */
      readonly previousPlayer: string | null;
    }
  | {
      readonly status: "exploded";
      readonly activePlayer: string;
      readonly challengePlayer: string | null;
    }
  | {
      readonly status: "finished";
      readonly winner: string;
      /** The players who are out, in the order in which they left the game. */
      readonly eliminated: readonly string[];
    }
);

export interface WordBombGame {
  readonly getSnapshot: () => WordBombView;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dispatch: (action: WordBombAction) => boolean;
  readonly dispose: () => void;
}

function viewOf(
  state: WordBombState,
  settings: WordBombSettings,
  lastElimination: WordBombElimination | null,
  eliminated: readonly string[],
): WordBombView {
  const { players, round, status } = state;
  const common = { settings, players, round, lastElimination };
  if (status === "finished") return { ...common, status, winner: state.winner, eliminated };
  const activePlayer = players[state.active]!;
  if (status === "running") {
    const { turn, prompt, previous } = state;
    return {
      ...common,
      status,
      activePlayer,
      turn,
      prompt,
      canUndo: previous !== null,
      nextPlayer: players[(state.active + 1) % players.length]!,
      previousPlayer: previous === null ? null : players[previous]!,
    };
  }
  if (status === "exploded") {
    const challengePlayer = state.previous === null ? null : players[state.previous]!;
    return { ...common, status, activePlayer, challengePlayer };
  }
  return { ...common, status, activePlayer };
}

/** The tasks of earlier matches, and where a newly drawn one is reported. */
export interface WordBombHistory {
  readonly used: readonly string[];
  readonly onDraw: (id: string) => void;
}

/** The list of played tasks (both card languages) after `id` was drawn. */
export function rememberWordBombPrompt(used: readonly string[], id: string): string[] {
  const all = [...wordBombPromptsFor("de"), ...wordBombPromptsFor("en")];
  return playedPrompts(all, [...used, id]);
}

/** A local match. Create one controller per match and dispose it when leaving the game. */
export function createWordBombGame(
  playersText: string,
  settings: WordBombSettings,
  runtime: WordBombRuntime = browserWordBombRuntime,
  history?: WordBombHistory,
): WordBombGame | null {
  const initial = createWordBomb(playersText);
  if (
    !initial ||
    (settings.phoneMode !== "passPhone" && settings.phoneMode !== "centerPhone") ||
    (settings.language !== "de" && settings.language !== "en")
  )
    return null;
  const kinds = wordBombPromptKinds.filter((kind) => settings.kinds.includes(kind));
  if (kinds.length === 0 || kinds.length !== settings.kinds.length) return null;

  const configuration = { ...settings, kinds };
  const prompts = wordBombPromptsFor(configuration.language);
  const listeners = new Set<() => void>();
  // Who begins a match is drawn; the seats keep their order.
  let state: WordBombState = {
    ...initial,
    active: randomIndex(initial.players.length, runtime.random),
    used: history?.used ?? [],
  };
  let lastElimination: WordBombElimination | null = null;
  let eliminated: readonly string[] = [];
  let view = viewOf(state, configuration, lastElimination, eliminated);
  let stopTimer: (() => void) | undefined;
  let disposed = false;

  function apply(event: WordBombEvent): boolean {
    const next = transitionWordBomb(state, event);
    if (next === state) return false;
    if (event.type === "confirm" && state.status === "exploded") {
      const index = event.challenge ? state.previous! : state.active;
      lastElimination = {
        player: state.players[index]!,
        round: state.round,
        challenged: event.challenge,
      };
      eliminated = [...eliminated, lastElimination.player];
    }
    const startsTimer = state.status !== "running" && next.status === "running";
    state = next;
    if (state.status !== "running") {
      stopTimer?.();
      stopTimer = undefined;
    } else if (startsTimer) {
      armTimer(state);
    }
    view = viewOf(state, configuration, lastElimination, eliminated);
    for (const listener of listeners) listener();
    return true;
  }

  function tick() {
    if (!disposed && state.status === "running") {
      apply({ type: "tick", round: state.round, now: runtime.now() });
    }
  }

  function armTimer(running: Extract<WordBombState, { status: "running" }>) {
    const { round, deadline } = running;
    stopTimer = runtime.schedule(
      () => {
        if (disposed || state.status !== "running" || state.round !== round) return;
        stopTimer = undefined;
        tick();
        if (state.status === "running" && state.round === round) armTimer(state);
      },
      Math.max(0, deadline - runtime.now()),
    );
  }

  function dispatch(action: WordBombAction): boolean {
    if (disposed || action.round !== state.round) return false;
    if (action.type === "start") {
      if (state.status !== "ready") return false;
      const now = runtime.now();
      if (!Number.isFinite(now)) return false;
      const prompt = drawPrompt(prompts, kinds, configuration.language, state.used, runtime.random);
      if (!prompt) return false;
      const seconds = drawFuseSeconds(runtime.random);
      if (!apply({ ...action, now, prompt, seconds })) return false;
      history?.onDraw(prompt.id);
      return true;
    }
    if (action.type === "confirm") return apply(action);
    return apply({ ...action, now: runtime.now() });
  }

  const stopWake = runtime.onWake(tick);

  return {
    getSnapshot: () => view,
    subscribe(listener) {
      if (!disposed) listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispatch,
    dispose() {
      if (disposed) return;
      disposed = true;
      stopTimer?.();
      stopWake();
      listeners.clear();
    },
  };
}

export { wordBombPromptsFor } from "../data/wordBombPrompts";
export {
  defaultWordBombSettings,
  toggleWordBombKind,
  wordBombPromptKinds,
} from "../business/games/word-bomb/settings";
export type {
  WordBombSettings,
  WordBombPhoneMode,
  WordBombPromptKind,
} from "../business/games/word-bomb/settings";
