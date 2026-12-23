/*
 * Words stay played across matches until the whole pool is through; then it starts again, without repeating the word
 * of the last match right away.
 */

/** The keys a new word may be drawn from. */
export function openImposterWords(pool: readonly string[], used: readonly string[]): string[] {
  const played = new Set(used);
  const open = pool.filter((key) => !played.has(key));
  if (open.length > 0) return open;
  const last = used.at(-1);
  const others = pool.filter((key) => key !== last);
  return others.length > 0 ? others : [...pool];
}

/** The played words after this one was drawn. */
export function rememberImposterWord(
  pool: readonly string[],
  used: readonly string[],
  drawn: string,
): string[] {
  const played = new Set(used);
  const through = pool.every((key) => played.has(key));
  const inPool = new Set(pool);
  const kept = used.filter((key) => key !== drawn && !(through && inPool.has(key)));
  return [...kept, drawn];
}
