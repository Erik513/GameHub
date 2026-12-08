import type { GameHubLanguage } from "../../settings/languageSettings";
import { randomIndex } from "../../shared/randomIndex";
import { parsePlayers } from "../../shared/players";

export interface Prompt {
  readonly id: string;
  readonly kind: string;
  readonly language: GameHubLanguage;
  readonly text: string;
}

interface Match {
  readonly players: readonly string[];
  readonly active: number;
  readonly round: number;
  readonly used: readonly string[];
}

export type WordBombState = Match &
  (
    | { readonly status: "ready" }
    | {
        readonly status: "running";
        readonly prompt: Prompt;
        readonly deadline: number;
        readonly turn: number;
        readonly previous: number | null;
      }
    | { readonly status: "exploded"; readonly previous: number | null }
    | { readonly status: "finished"; readonly winner: string }
  );

export type WordBombEvent =
  | {
      readonly type: "start";
      readonly round: number;
      readonly now: number;
      readonly seconds: number;
      readonly prompt: Prompt;
    }
  | {
      readonly type: "pass" | "undo";
      readonly round: number;
      readonly turn: number;
      readonly now: number;
    }
  | { readonly type: "tick"; readonly round: number; readonly now: number }
  | { readonly type: "confirm"; readonly round: number; readonly challenge: boolean };

export function createWordBomb(playersText: string): WordBombState | null {
  const players = parsePlayers(playersText);
  return players.length >= 2 ? { status: "ready", players, active: 0, round: 1, used: [] } : null;
}

export function drawFuseSeconds(random: () => number): number {
  return 15 + randomIndex(31, random);
}

export function drawPrompt(
  prompts: readonly Prompt[],
  kinds: readonly string[],
  language: Prompt["language"],
  used: readonly string[],
  random: () => number,
): Prompt | undefined {
  const ids = new Set<string>();
  for (const prompt of prompts) {
    if (
      !prompt.id.trim() ||
      !prompt.kind.trim() ||
      !prompt.text.trim() ||
      (prompt.language !== "de" && prompt.language !== "en") ||
      ids.has(prompt.id)
    )
      throw new RangeError("Prompts must be valid and have unique IDs");
    ids.add(prompt.id);
  }
  const eligible = prompts.filter(
    (prompt) => prompt.language === language && kinds.includes(prompt.kind),
  );
  const availableKinds = [...new Set(eligible.map((prompt) => prompt.kind))];
  if (availableKinds.length === 0) return undefined;
  const kind = availableKinds[randomIndex(availableKinds.length, random)];
  const pool = eligible.filter((prompt) => prompt.kind === kind);
  if (pool.length === 0) return undefined;
  const history = used.filter((id) => pool.some((prompt) => prompt.id === id));
  const count = history.length % pool.length;
  const recent = count === 0 ? [] : history.slice(-count);
  const candidates = pool.filter((prompt) => !recent.includes(prompt.id));
  return candidates[randomIndex(candidates.length, random)];
}

export function transitionWordBomb(state: WordBombState, event: WordBombEvent): WordBombState {
  if (state.round !== event.round) return state;
  if (state.status === "ready" && event.type === "start") {
    if (
      !Number.isFinite(event.now) ||
      !Number.isInteger(event.seconds) ||
      event.seconds < 15 ||
      event.seconds > 45
    )
      return state;
    return {
      ...state,
      status: "running",
      deadline: event.now + event.seconds * 1000,
      turn: 0,
      previous: null,
      prompt: event.prompt,
      used: [...state.used, event.prompt.id],
    };
  }
  if (
    state.status === "running" &&
    (event.type === "tick" || event.type === "pass" || event.type === "undo")
  ) {
    if (!Number.isFinite(event.now)) return state;
    const { players, active, round, used, previous } = state;
    if (event.now >= state.deadline)
      return { status: "exploded", players, active, round, used, previous };
    if (event.type === "tick" || event.turn !== state.turn) return state;
    if (event.type === "pass")
      return {
        ...state,
        active: (active + 1) % players.length,
        turn: state.turn + 1,
        previous: active,
      };
    if (previous !== null)
      return { ...state, active: previous, turn: state.turn + 1, previous: null };
  }
  if (state.status === "exploded" && event.type === "confirm") {
    if (event.challenge && state.previous === null) return state;
    const eliminated = event.challenge ? (state.previous ?? state.active) : state.active;
    const players = state.players.filter((_, index) => index !== eliminated);
    const next = {
      players,
      active: eliminated % players.length,
      round: state.round + 1,
      used: state.used,
    };
    const [winner] = players;
    return players.length === 1 && winner !== undefined
      ? { ...next, status: "finished", winner }
      : { ...next, status: "ready" };
  }
  return state;
}
