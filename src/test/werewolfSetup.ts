import { parsePlayers } from "../business/shared/players";
import {
  drawAutomaticWerewolfLineup,
  resolveAutomaticWerewolfLineup,
  type AutomaticWerewolfLineup,
} from "../business/games/werewolf/automaticSetup";
import { createCheckedWerewolf } from "../business/games/werewolf/balancedSetup";
import type {
  WerewolfSettings,
  WerewolfSpecialRole,
} from "../business/games/werewolf/configuration";
import type { WerewolfState } from "../business/games/werewolf/stateMachine";

/** Start helpers for tests: a match from an automatic line-up. The game itself starts through the fixed or variable setup. */

export function createBalancedWerewolf(
  playersText: string,
  narrator: string,
  random: () => number,
  roles: readonly WerewolfSpecialRole[],
  settings: Partial<WerewolfSettings> = {},
): WerewolfState | null {
  const lineup = resolveAutomaticWerewolfLineup(parsePlayers(playersText).length, roles, settings);
  if (!lineup) return null;
  return createResolvedWerewolf(playersText, narrator, random, lineup);
}

/** The returned match contains private role information and belongs to the narrator. */
export function createRandomWerewolf(
  playersText: string,
  narrator: string,
  random: () => number,
  pool: readonly WerewolfSpecialRole[],
  roleCount: number,
  settings: Partial<WerewolfSettings> = {},
): WerewolfState | null {
  const players = parsePlayers(playersText);
  if (
    !narrator.trim() ||
    players.some((player) => player.toLocaleLowerCase() === narrator.trim().toLocaleLowerCase())
  )
    return null;
  const lineup = drawAutomaticWerewolfLineup(players.length, pool, roleCount, random, settings);
  if (!lineup) return null;
  return createResolvedWerewolf(playersText, narrator, random, lineup);
}

/** Validates every random draw, including shuffle, drunk and amulet assignment. */
export function createResolvedWerewolf(
  playersText: string,
  narrator: string,
  random: () => number,
  lineup: AutomaticWerewolfLineup,
): WerewolfState | null {
  return createCheckedWerewolf(playersText, narrator, random, lineup.roles, {
    ...lineup.settings,
    wolfCount: lineup.balance.recommendedWolfCount,
  });
}
