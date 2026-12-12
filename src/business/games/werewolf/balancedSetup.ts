import { guardRandom } from "../../shared/random";
import { createWerewolf, type WerewolfState } from "./stateMachine";
import type { WerewolfSettings, WerewolfSpecialRole } from "./configuration";

/** Shared private factory; callers validate setup policy before entering this function. */
export function createCheckedWerewolf(
  playersText: string,
  narrator: string,
  random: () => number,
  roles: readonly WerewolfSpecialRole[],
  settings: Partial<WerewolfSettings>,
): WerewolfState | null {
  const guard = guardRandom(random);
  const match = createWerewolf(playersText, narrator, guard.random, roles, settings);
  return guard.broken() ? null : match;
}
