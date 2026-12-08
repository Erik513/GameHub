/** Picks an index from a nonempty collection using a random sample in [0, 1). */
export function randomIndex(length: number, random: () => number): number {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1)
    throw new RangeError("Random values must be finite and in [0, 1).");
  return Math.floor(value * length);
}
