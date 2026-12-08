import {
  createImposter,
  roleForCurrentPlayer,
  transitionImposter,
  type ImposterEvent,
  type ImposterState,
  type ImposterVoteMode,
  type ImposterVoteResult,
} from "../business/games/imposter/stateMachine";
import {
  imposterWordKey,
  validateImposterCard,
  type ImposterCardDraft,
} from "../business/games/imposter/customCards";
import type { GameHubLanguage } from "../business/settings/languageSettings";
import { parsePlayers } from "../business/shared/players";
import { randomIndex } from "../business/shared/randomIndex";
import { imposterWordsFor } from "../data/imposterWords";
import { onImposterPageHide } from "../infrastructure/imposterPrivacy";

export type ImposterCardSource = "standard" | "combined" | "custom";

export interface ImposterSettings {
  readonly cardSource?: ImposterCardSource;
  readonly language: GameHubLanguage;
  readonly mode: ImposterVoteMode;
  readonly hint: boolean;
}

export function defaultImposterSettings(language: GameHubLanguage): ImposterSettings {
  return { language, mode: "table", hint: false, cardSource: "combined" };
}

type RoleAction =
  | { readonly type: "revealRole"; readonly player: string }
  | { readonly type: "hideRole"; readonly player: string };
export type ImposterAction = ImposterEvent | RoleAction;

type Reveal =
  | { readonly role: "imposter"; readonly clue: string | null }
  | { readonly role: "group"; readonly word: string };

export type ImposterView = {
  readonly settings: ImposterSettings;
  readonly players: readonly string[];
  readonly lastVote: ImposterVoteResult | null;
} & (
  | {
      readonly status: "roles";
      readonly player: string;
      readonly position: number;
      readonly reveal: Reveal | null;
      readonly canContinue: boolean;
      readonly canGoBack: boolean;
    }
  | {
      readonly status: "hints";
      readonly round: 1 | 2 | 3;
      readonly speakingOrder: readonly string[];
      readonly canContinue: boolean;
    }
  | {
      readonly status: "vote";
      readonly kind: Extract<ImposterState, { status: "vote" }>["kind"];
      readonly candidates: readonly string[];
      readonly voter: string | null;
      readonly canGoBack: boolean;
    }
  | { readonly status: "guess"; readonly imposter: string }
  | {
      readonly status: "finished";
      readonly imposter: string;
      readonly winner: "imposter" | "group";
      readonly word: string;
    }
);

export interface ImposterGame {
  readonly getSnapshot: () => ImposterView;
  readonly subscribe: (listener: () => void) => () => void;
  readonly dispatch: (action: ImposterAction) => boolean;
  readonly dispose: () => void;
}

function viewOf(
  state: ImposterState,
  settings: ImposterSettings,
  visible: boolean,
  seen: ReadonlySet<string>,
): ImposterView {
  const { status, players, lastVote } = state;
  const common = { settings, players, lastVote };
  switch (status) {
    case "roles":
      return {
        ...common,
        status,
        player: players[state.index]!,
        position: state.index + 1,
        reveal: visible ? roleForCurrentPlayer(state) : null,
        canContinue: seen.has(players[state.index]!),
        canGoBack: state.index > 0,
      };
    case "hints":
      return {
        ...common,
        status,
        round: state.round,
        speakingOrder: state.speakingOrder,
        canContinue: state.round < 3,
      };
    case "vote": {
      const voter = state.mode === "secret" ? players[state.votes.length]! : null;
      return {
        ...common,
        status,
        kind: state.kind,
        candidates: state.candidates.filter((candidate) => candidate !== voter),
        voter,
        canGoBack: state.votes.length > 0 || state.kind !== "runoff",
      };
    }
    case "guess":
      return { ...common, status, imposter: state.imposter };
    case "finished":
      return {
        ...common,
        status,
        imposter: state.imposter,
        winner: state.winner,
        word: state.words.word,
      };
  }
}

/** Starts one private pass-the-phone match. The UI only receives the phase-specific snapshot. */
export function createImposterGame(
  playersText: string,
  settings: ImposterSettings,
  random: () => number = Math.random,
  customCards: readonly ImposterCardDraft[] = [],
): ImposterGame | null {
  if (
    parsePlayers(playersText).length < 3 ||
    (settings.language !== "de" && settings.language !== "en") ||
    (settings.mode !== "table" && settings.mode !== "secret") ||
    typeof settings.hint !== "boolean"
  )
    return null;
  const source = settings.cardSource ?? "combined";
  if (source !== "standard" && source !== "combined" && source !== "custom") return null;
  const configuration = { ...settings, cardSource: source };
  const { language } = configuration;
  const wordsByKey = new Map(
    (source === "custom" ? [] : imposterWordsFor(language)).map((pair) => [
      imposterWordKey(pair.word, language),
      pair,
    ]),
  );
  if (source !== "standard") {
    for (const draft of customCards) {
      if (draft.language !== language) continue;
      const card = validateImposterCard(draft);
      if (card) wordsByKey.set(imposterWordKey(card.word, language), card);
    }
  }
  const words = [...wordsByKey.values()];
  if (!words.length) return null;
  const sample = random();
  let selected: number;
  try {
    selected = randomIndex(words.length, () => sample);
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
  const pair = words[selected]!;
  const initial = createImposter(
    playersText,
    pair,
    {
      mode: configuration.mode,
      hint: configuration.hint && pair.clue !== "",
    },
    random,
  );
  if (!initial) return null;

  const listeners = new Set<() => void>();
  let state = initial;
  let visible = false;
  // Who has looked at their card: going back and forth does not ask them to look again.
  const seen = new Set<string>();
  let disposed = false;
  let view = viewOf(state, configuration, visible, seen);

  function publish() {
    view = viewOf(state, configuration, visible, seen);
    for (const listener of listeners) listener();
  }

  function cover() {
    if (!visible) return;
    visible = false;
    publish();
  }

  function dispatch(action: ImposterAction): boolean {
    if (disposed) return false;
    if (action.type === "revealRole" || action.type === "hideRole") {
      if (state.status !== "roles" || state.players[state.index] !== action.player) return false;
      const reveal = action.type === "revealRole";
      if (visible === reveal) return false;
      visible = reveal;
      seen.add(action.player);
      publish();
      return true;
    }
    if (action.type === "roleSeen" && !seen.has(action.player)) return false;
    const next = transitionImposter(state, action);
    if (next === state) return false;
    state = next;
    // Every card is covered when the phone is handed on.
    visible = false;
    publish();
    return true;
  }

  const stopCover = onImposterPageHide(cover);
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
      cover();
      stopCover();
      listeners.clear();
    },
  };
}
