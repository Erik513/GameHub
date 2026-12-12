import { parsePlayers } from "../../shared/players";
import { guardRandom, randomIndex, shuffle } from "../../shared/random";

/** The roles need three people; more than twelve make the hint rounds drag. */
export const imposterPlayerLimits = { minimum: 3, maximum: 12 } as const;

export interface WordPair {
  readonly word: string;
  readonly clue: string;
}
export type ImposterVoteMode = "table" | "secret";
type Round = 1 | 2 | 3;

export interface ImposterBallot {
  readonly voter: string;
  readonly candidate: string;
}

/** The one vote of a game: the person the table agreed on, or every secret ballot. */
export type ImposterVote =
  | { readonly mode: "table"; readonly accused: string }
  | { readonly mode: "secret"; readonly ballots: readonly ImposterBallot[] };

export interface ImposterResult {
  readonly vote: ImposterVote;
  readonly guessed: boolean;
  readonly imposterWon: boolean;
  /** The players other than the imposter who won. */
  readonly groupWinners: readonly string[];
}

interface Match {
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
        /** How the group votes this time; decided when the vote is called. */
        readonly mode: ImposterVoteMode | null;
        readonly votes: readonly string[];
        /** The hint round the vote was called in. */
        readonly round: Round;
      }
    | { readonly status: "guess"; readonly vote: ImposterVote }
    | ({ readonly status: "finished" } & ImposterResult)
  );

export type ImposterEvent =
  | { readonly type: "roleSeen" | "roleBack"; readonly player: string }
  | { readonly type: "continue" | "vote"; readonly round: Round }
  | { readonly type: "tableResult"; readonly round: Round; readonly accused: string }
  | {
      readonly type: "ballot";
      readonly round: Round;
      readonly voter: string;
      readonly candidate: string;
    }
  | { readonly type: "voteMode"; readonly round: Round; readonly mode: ImposterVoteMode }
  | { readonly type: "voteBack"; readonly round: Round; readonly voter: string | null }
  | { readonly type: "guess"; readonly correct: boolean };

export function createImposter(
  text: string,
  words: WordPair,
  settings: { hint: boolean },
  random: () => number,
): ImposterState | null {
  const players = parsePlayers(text);
  if (
    players.length < imposterPlayerLimits.minimum ||
    players.length > imposterPlayerLimits.maximum ||
    !settings ||
    typeof settings.hint !== "boolean" ||
    !words ||
    typeof words.word !== "string" ||
    typeof words.clue !== "string" ||
    !words.word.trim() ||
    (settings.hint && !words.clue.trim())
  )
    return null;
  const guard = guardRandom(random);
  const [imposter] = shuffle(players, guard.random);
  const first = randomIndex(players.length, guard.random);
  if (!imposter || guard.broken()) return null;
  return {
    status: "roles",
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

/**
 * Who won: a right guess wins for the imposter alone. Otherwise everyone who chose the imposter wins,
 * and the imposter wins as soon as one of the others did not choose them.
 */
function resolve(state: Match, vote: ImposterVote, guessed: boolean): ImposterResult {
  const others = state.players.filter((player) => player !== state.imposter);
  const right = others.filter((player) =>
    vote.mode === "table"
      ? vote.accused === state.imposter
      : vote.ballots.some(
          (ballot) => ballot.voter === player && ballot.candidate === state.imposter,
        ),
  );
  return {
    vote,
    guessed,
    imposterWon: guessed || right.length < others.length,
    groupWinners: guessed ? [] : right,
  };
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
      return { ...state, status: "vote", mode: null, votes: [], round: state.round };
    if (state.round !== 3) return { ...state, round: state.round === 1 ? 2 : 3 };
  }
  if (
    state.status === "vote" &&
    event.type === "tableResult" &&
    state.mode === "table" &&
    event.round === state.round &&
    state.players.includes(event.accused)
  ) {
    return { ...state, status: "guess", vote: { mode: "table", accused: event.accused } };
  }
  if (
    state.status === "vote" &&
    event.type === "ballot" &&
    state.mode === "secret" &&
    event.round === state.round
  ) {
    if (
      state.speakingOrder[state.votes.length] !== event.voter ||
      event.candidate === event.voter ||
      !state.players.includes(event.candidate)
    )
      return state;
    const votes = [...state.votes, event.candidate];
    if (votes.length < state.players.length) return { ...state, votes };
    const ballots = votes.map((candidate, index) => ({
      voter: state.speakingOrder[index]!,
      candidate,
    }));
    return { ...state, status: "guess", vote: { mode: "secret", ballots } };
  }
  if (
    state.status === "vote" &&
    event.type === "voteMode" &&
    state.mode === null &&
    event.round === state.round &&
    (event.mode === "table" || event.mode === "secret")
  ) {
    return { ...state, mode: event.mode };
  }
  if (state.status === "vote" && event.type === "voteBack" && event.round === state.round) {
    const voter = state.mode === "secret" ? state.speakingOrder[state.votes.length] : null;
    if (event.voter !== voter) return state;
    // The person before votes again; their vote is taken back and stays secret.
    if (state.votes.length > 0) return { ...state, votes: state.votes.slice(0, -1) };
    // Nobody has voted yet: choose again how to vote.
    if (state.mode !== null) return { ...state, mode: null };
    // The vote was called by mistake.
    return { ...state, status: "hints", round: state.round };
  }
  if (state.status === "guess" && event.type === "guess") {
    return { ...state, status: "finished", ...resolve(state, state.vote, event.correct) };
  }
  return state;
}
