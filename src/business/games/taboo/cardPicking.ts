import { randomIndex } from "../../shared/random";
import { validateCard, type Difficulty, type TabooCard } from "./model";

/** What the game modes share when they draw cards and take them over. */

/** One random card, preferring those that were never played; nothing when there is none. */
export function pickPreferringUnplayed(
  cards: readonly TabooCard[],
  playedIds: ReadonlySet<string>,
  random: () => number,
): TabooCard | undefined {
  const fresh = cards.filter((card) => !playedIds.has(card.id));
  const choices = fresh.length > 0 ? fresh : cards;
  return choices[randomIndex(choices.length, random)];
}

/**
 * Picks one card of exactly the given difficulty that is not excluded. There is no fallback to
 * another difficulty: that would make it easier or harder for one team than for the others.
 */
export function pickCardOfDifficulty(
  pool: readonly TabooCard[],
  difficulty: Difficulty,
  excludedIds: ReadonlySet<string>,
  playedIds: ReadonlySet<string>,
  random: () => number = Math.random,
): TabooCard | undefined {
  const free = pool.filter((card) => card.difficulty === difficulty && !excludedIds.has(card.id));
  return pickPreferringUnplayed(free, playedIds, random);
}

/** The card as the game takes it over: valid, in the card language and not used yet. */
export function validCardFor(
  language: TabooCard["language"],
  input: TabooCard,
  taken: ReadonlySet<string>,
): TabooCard | undefined {
  const result = validateCard(input);
  if (!result.valid || result.value.language !== language || taken.has(result.value.id))
    return undefined;
  return result.value;
}
