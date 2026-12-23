import {
  createImposter,
  imposterPlayerLimits,
  roleForCurrentPlayer,
  transitionImposter,
  type ImposterEvent,
  type ImposterResult,
  type ImposterState,
  type ImposterVoteMode,
} from "../business/games/imposter/stateMachine";
import {
  imposterWordKey,
  validateImposterCard,
  type ImposterCardDraft,
} from "../business/games/imposter/customCards";
import { openImposterWords, rememberImposterWord } from "../business/games/imposter/playedWords";
import type { GameHubLanguage } from "../business/settings/languageSettings";
import { parsePlayers } from "../business/shared/players";
import { guardRandom, randomIndex } from "../business/shared/random";
import { imposterWordsFor } from "../data/imposterWords";
import { createMatchStore } from "./matchStore";
import { onImposterPageHide } from "../infrastructure/imposterPrivacy";

/** The cards that come with the app in a language, to look at them. */
export function standardImposterCards(language: GameHubLanguage) {
  return imposterWordsFor(language);
}

export type ImposterCardSource = "standard" | "combined" | "custom";

/** "giver": one person sits out and thinks up the word (and the clue) for the others. */
export type ImposterMode = "normal" | "giver";

export interface ImposterSettings {
  readonly cardSource?: ImposterCardSource;
  readonly mode?: ImposterMode;
  readonly language: GameHubLanguage;
  readonly hint: boolean;
}

export function defaultImposterSettings(language: GameHubLanguage): ImposterSettings {
  return { language, hint: false, cardSource: "standard" };
}

/** One word the cards of a game can give, with the id it is remembered by. */
export interface ImposterPoolWord {
  readonly id: string;
  readonly word: string;
  readonly clue: string;
}

/** Everything a match can draw: the cards of the chosen source in the card language; an own card wins over a standard one. */
export function imposterPool(
  language: GameHubLanguage,
  source: ImposterCardSource,
  customCards: readonly ImposterCardDraft[],
): ImposterPoolWord[] {
  const words = new Map<string, ImposterPoolWord>();
  const add = ({ word, clue }: { readonly word: string; readonly clue: string }) => {
    const id = `${language}:${imposterWordKey(word, language)}`;
    words.set(id, { id, word, clue });
  };
  if (source !== "custom") imposterWordsFor(language).forEach(add);
  if (source !== "standard") {
    for (const draft of customCards) {
      if (draft.language !== language) continue;
      const card = validateImposterCard(draft);
      if (card) add(card);
    }
  }
  return [...words.values()];
}

/** The words that were played before and where the new list goes. */
export interface ImposterWordMemory {
  readonly used: readonly string[];
  readonly remember: (used: string[]) => void;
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
      readonly round: 1 | 2 | 3;
      readonly candidates: readonly string[];
      readonly mode: ImposterVoteMode | null;
      readonly voter: string | null;
    }
  | { readonly status: "guess"; readonly imposter: string }
  | ({
      readonly status: "finished";
      readonly imposter: string;
      readonly word: string;
    } & ImposterResult)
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
  const { status, players } = state;
  const common = { settings, players };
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
      const voter = state.mode === "secret" ? state.speakingOrder[state.votes.length]! : null;
      return {
        ...common,
        status,
        round: state.round,
        mode: state.mode,
        candidates: players.filter((candidate) => candidate !== voter),
        voter,
      };
    }
    case "guess":
      return { ...common, status, imposter: state.imposter };
    case "finished":
      return {
        ...common,
        status,
        imposter: state.imposter,
        vote: state.vote,
        guessed: state.guessed,
        imposterWon: state.imposterWon,
        groupWinners: state.groupWinners,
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
  /** A word that was thought up for this round only; it replaces the cards and is never stored. */
  givenWords?: { readonly word: string; readonly clue: string },
  /** Words stay played across matches; without it every word can come again. */
  memory?: ImposterWordMemory,
): ImposterGame | null {
  if (
    parsePlayers(playersText).length < imposterPlayerLimits.minimum ||
    (settings.language !== "de" && settings.language !== "en") ||
    typeof settings.hint !== "boolean"
  )
    return null;
  const source = settings.cardSource ?? "standard";
  if (source !== "standard" && source !== "combined" && source !== "custom") return null;
  const configuration = { ...settings, cardSource: source };
  const { language } = configuration;
  let pair: { readonly word: string; readonly clue: string };
  let played: string[] | undefined;
  if (givenWords) {
    const word = givenWords.word.trim().replace(/\s+/g, " ");
    const clue = givenWords.clue.trim().replace(/\s+/g, " ");
    // The clue is needed only when the imposter gets one; then it must differ from the word.
    const clueFine = clue !== "" && validateImposterCard({ word, clue, language }) !== null;
    if (!word || (configuration.hint && !clueFine)) return null;
    pair = { word, clue: configuration.hint ? clue : "" };
  } else {
    const words = imposterPool(language, source, customCards);
    if (!words.length) return null;
    const ids = words.map((entry) => entry.id);
    const open = new Set(memory ? openImposterWords(ids, memory.used) : ids);
    const drawable = words.filter((entry) => open.has(entry.id));
    const guard = guardRandom(random);
    const selected = randomIndex(drawable.length, guard.random);
    if (guard.broken()) return null;
    const drawn = drawable[selected]!;
    pair = { word: drawn.word, clue: drawn.clue };
    if (memory) played = rememberImposterWord(ids, memory.used, drawn.id);
  }
  const initial = createImposter(
    playersText,
    pair,
    {
      hint: configuration.hint && pair.clue !== "",
    },
    random,
  );
  if (!initial) return null;
  if (played) memory?.remember(played);

  let state = initial;
  let visible = false;
  // Who has looked at their card: going back and forth does not ask them to look again.
  const seen = new Set<string>();
  const store = createMatchStore(() => viewOf(state, configuration, visible, seen));

  function cover() {
    if (!visible) return;
    visible = false;
    store.publish();
  }

  function dispatch(action: ImposterAction): boolean {
    if (store.isDisposed()) return false;
    if (action.type === "revealRole" || action.type === "hideRole") {
      if (state.status !== "roles" || state.players[state.index] !== action.player) return false;
      const reveal = action.type === "revealRole";
      if (visible === reveal) return false;
      visible = reveal;
      seen.add(action.player);
      store.publish();
      return true;
    }
    if (action.type === "roleSeen" && !seen.has(action.player)) return false;
    const next = transitionImposter(state, action);
    if (next === state) return false;
    state = next;
    // Every card is covered when the phone is handed on.
    visible = false;
    store.publish();
    return true;
  }

  const stopCover = onImposterPageHide(cover);
  return {
    getSnapshot: store.getSnapshot,
    subscribe: store.subscribe,
    dispatch,
    dispose() {
      store.dispose(() => {
        cover();
        stopCover();
      });
    },
  };
}
