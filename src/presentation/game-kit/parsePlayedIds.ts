/** The ids of the played entries of a game as they were saved. */
export function parsePlayedIds(raw: unknown): readonly string[] | undefined {
  return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string") : undefined;
}
