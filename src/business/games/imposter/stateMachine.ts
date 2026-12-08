import { parsePlayers } from "../../shared/players";
import { shuffle } from "../../shared/shuffle";

export interface WordPair {
  readonly word: string;
  readonly clue: string;
}
export type ImposterVoteMode = "table" | "secret";
type VoteKind = "early" | "final" | "runoff";
type Round = 1 | 2 | 3;

export interface ImposterVoteResult {
  readonly kind: VoteKind;
  readonly leaders: readonly string[];
  readonly totals: readonly { readonly candidate: string; readonly votes: number }[] | null;
}

interface Match {
  readonly lastVote: ImposterVoteResult | null;
  readonly players: readonly string[];
  readonly imposter: string;
  readonly words: WordPair;
  readonly hint: boolean;
  readonly speakingOrder: readonly string[];
}

export type ImposterState = Match &
  (
    | { readonly status: "roles"; readonly index: number }
    | { readonly status: "hints"; readonly round: Round }
    | {
        readonly status: "vote";
        readonly kind: VoteKind;
        /** How the group votes this time; decided when the vote is called. */
        readonly mode: ImposterVoteMode | null;
        readonly candidates: readonly string[];
        readonly votes: readonly string[];
        /** The hint round the vote was called in. */
        readonly round: Round;
      }
    | { readonly status: "guess" }
    | { readonly status: "finished"; readonly winner: "imposter" | "group" }
  );

export type ImposterEvent =
  | { readonly type: "roleSeen" | "roleBack"; readonly player: string }
  | { readonly type: "continue" | "vote"; readonly round: Round }
  | { readonly type: "tableResult"; readonly kind: VoteKind; readonly leaders: readonly string[] }
  | {
      readonly type: "ballot";
      readonly kind: VoteKind;
      readonly voter: string;
      readonly candidate: string;
    }
  | { readonly type: "voteMode"; readonly kind: VoteKind; readonly mode: ImposterVoteMode }
  | { readonly type: "voteBack"; readonly kind: VoteKind; readonly voter: string | null }
  | { readonly type: "guess"; readonly correct: boolean };

export function createImposter(
  text: string,
  words: WordPair,
  settings: { hint: boolean },
  random: () => number,
): ImposterState | null {
  const players = parsePlayers(text);
  if (
    players.length < 3 ||
    !settings ||
    typeof settings.hint !== "boolean" ||
    !words ||
    typeof words.word !== "string" ||
    typeof words.clue !== "string" ||
    !words.word.trim() ||
    (settings.hint && !words.clue.trim())
  )
    return null;
  let invalidRandom = false;
  const checkedRandom = () => {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      invalidRandom = true;
      return 0;
    }
    return value;
  };
  const [imposter] = shuffle(players, checkedRandom);
  const first = Math.floor(checkedRandom() * players.length);
  if (!imposter || invalidRandom) return null;
  return {
    status: "roles",
    lastVote: null,
    index: 0,
    players,
    imposter,
    words: { ...words },
    hint: settings.hint,
    speakingOrder: [...players.slice(first), ...players.slice(0, first)],
  };
}

export function roleForCurrentPlayer(state: ImposterState) {
  if (state.status !== "roles") return null;
  const player = state.players[state.index];
  if (player === state.imposter)
    return { role: "imposter" as const, clue: state.hint ? state.words.clue : null };
  return { role: "group" as const, word: state.words.word };
}

function voting(
  state: Match,
  kind: VoteKind,
  round: Round,
  candidates = state.players,
): ImposterState {
  const common = { ...state, status: "vote" as const, kind, round };
  return { ...common, mode: null, candidates: [...candidates], votes: [] };
}

function resolveVote(
  state: Extract<ImposterState, { status: "vote" }>,
  leaders: readonly string[],
  totals: ImposterVoteResult["totals"] = null,
): ImposterState {
  const resolved = { ...state, lastVote: { kind: state.kind, leaders: [...leaders], totals } };
  if (leaders.length === 1)
    return leaders[0] === state.imposter
      ? { ...resolved, status: "guess" }
      : { ...resolved, status: "finished", winner: "imposter" };
  if (state.kind === "early") return { ...resolved, status: "hints", round: 2 };
  if (state.kind === "final") return voting(resolved, "runoff", state.round, leaders);
  return { ...resolved, status: "finished", winner: "imposter" };
}

export function transitionImposter(state: ImposterState, event: ImposterEvent): ImposterState {
  if (
    state.status === "roles" &&
    event.type === "roleSeen" &&
    state.players[state.index] === event.player
  ) {
    return state.index + 1 === state.players.length
      ? { ...state, status: "hints", round: 1 }
      : { ...state, index: state.index + 1 };
  }
  if (
    state.status === "roles" &&
    event.type === "roleBack" &&
    state.index > 0 &&
    state.players[state.index] === event.player
  ) {
    return { ...state, index: state.index - 1 };
  }
  if (
    state.status === "hints" &&
    (event.type === "continue" || event.type === "vote") &&
    event.round === state.round
  ) {
    if (event.type === "vote")
      return voting(state, state.round === 1 ? "early" : "final", state.round);
    if (state.round !== 3) return { ...state, round: state.round === 1 ? 2 : 3 };
  }
  if (
    state.status === "vote" &&
    event.type === "tableResult" &&
    state.mode === "table" &&
    event.kind === state.kind
  ) {
    const { leaders } = event;
    if (
      leaders.length &&
      new Set(leaders).size === leaders.length &&
      leaders.every((player) => state.candidates.includes(player))
    ) {
      return resolveVote(state, leaders);
    }
  }
  if (
    state.status === "vote" &&
    event.type === "ballot" &&
    state.mode === "secret" &&
    event.kind === state.kind
  ) {
    if (
      state.speakingOrder[state.votes.length] !== event.voter ||
      event.candidate === event.voter ||
      !state.candidates.includes(event.candidate)
    )
      return state;
    const votes = [...state.votes, event.candidate];
    if (votes.length < state.players.length) return { ...state, votes };
    const totals = state.candidates.map((candidate) => ({
      candidate,
      votes: votes.filter((vote) => vote === candidate).length,
    }));
    const highest = Math.max(...totals.map((entry) => entry.votes));
    return resolveVote(
      state,
      totals.filter((entry) => entry.votes === highest).map((entry) => entry.candidate),
      totals,
    );
  }
  if (
    state.status === "vote" &&
    event.type === "voteMode" &&
    state.mode === null &&
    event.kind === state.kind &&
    (event.mode === "table" || event.mode === "secret")
  ) {
    return { ...state, mode: event.mode };
  }
  if (state.status === "vote" && event.type === "voteBack" && event.kind === state.kind) {
    const voter = state.mode === "secret" ? state.speakingOrder[state.votes.length] : null;
    if (event.voter !== voter) return state;
    // The person before votes again; their vote is taken back and stays secret.
    if (state.votes.length > 0) return { ...state, votes: state.votes.slice(0, -1) };
    // Nobody has voted yet: choose again how to vote.
    if (state.mode !== null) return { ...state, mode: null };
    // The vote was called by mistake. A runoff follows a result and stays.
    if (state.kind !== "runoff") return { ...state, status: "hints", round: state.round };
  }
  if (state.status === "guess" && event.type === "guess") {
    return { ...state, status: "finished", winner: event.correct ? "imposter" : "group" };
  }
  return state;
}
