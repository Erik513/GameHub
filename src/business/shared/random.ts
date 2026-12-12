/**
 * Everything the games need from chance. The random source is always a function that returns a value
 * in [0, 1), so tests can inject their own.
 */

const isSample = (value: number) => Number.isFinite(value) && value >= 0 && value < 1;

/** Picks an index of a collection with `length` entries. */
export function randomIndex(length: number, random: () => number): number {
  const value = random();
  if (!isSample(value)) throw new RangeError("Random values must be finite and in [0, 1).");
  return Math.floor(value * length);
}

/** Returns a uniformly shuffled copy (Fisher-Yates). */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const other = randomIndex(index + 1, random);
    const current = shuffled[index] as T;
    shuffled[index] = shuffled[other] as T;
    shuffled[other] = current;
  }
  return shuffled;
}

/**
 * Wraps a random source for a setup that must not throw: a broken value is replaced by 0 and
 * remembered, so the caller can drop the whole result afterwards.
 */
export function guardRandom(random: () => number): {
  readonly random: () => number;
  readonly broken: () => boolean;
} {
  let broken = false;
  return {
    random: () => {
      const value = random();
      if (isSample(value)) return value;
      broken = true;
      return 0;
    },
    broken: () => broken,
  };
}
