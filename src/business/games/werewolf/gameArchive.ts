import type { WerewolfLogEntry } from "./eventLog";
import type { WerewolfState } from "./stateMachine";
import type { Side } from "./stateTypes";

/**
 * What stays of a game after it was removed: who had which role and the log of everything that was decided and who
 * died why. Kept for looking up afterwards what happened; the game cannot be continued from it.
 */
export interface ArchivedWerewolfGame {
  readonly players: readonly { readonly name: string; readonly role: string }[];
  /** Null for a game that was ended before a side had won. */
  readonly winner: Side | null;
  readonly history: readonly WerewolfLogEntry[];
}

/** The log of a game, or null when nothing was played yet (only roles were looked at): it would replace a real log. */
export function archiveWerewolfGame(state: WerewolfState): ArchivedWerewolfGame | null {
  const played = state.history.some(
    (entry) => entry.kind !== "action" || entry.event.type !== "roleSeen",
  );
  if (!played) return null;
  return {
    history: state.history,
    players: state.players.map(({ name, role }) => ({ name, role })),
    winner: state.status === "finished" ? state.winner : null,
  };
}
