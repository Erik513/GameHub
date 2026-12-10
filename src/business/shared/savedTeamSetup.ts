import type { TeamSetupValue } from "./teamSetup";

/**
 * Reads remembered data that came from outside (storage can hold anything). Returns nothing unless
 * every field has the expected shape, so broken data never reaches the setup screen.
 */
export function parseSavedTeamSetup(raw: unknown): TeamSetupValue | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { assignment, count, names, order, playersText } = raw as Record<string, unknown>;
  if (
    typeof count !== "number" ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 100 ||
    !Array.isArray(names) ||
    !names.every((name): name is string => typeof name === "string") ||
    !isOrder(order) ||
    typeof playersText !== "string" ||
    typeof assignment !== "object" ||
    assignment === null ||
    Array.isArray(assignment)
  ) {
    return undefined;
  }
  const entries = Object.entries(assignment);
  if (
    !entries.every(([, team]) => typeof team === "number" && Number.isInteger(team) && team >= 0)
  ) {
    return undefined;
  }
  return {
    assignment: Object.fromEntries(entries),
    count,
    names,
    // Groups that were saved before the order was a list used the words "random" and "entered".
    order: Array.isArray(order) ? order : [],
    playersText,
  };
}

/** A list of team indexes, or one of the two words an older version saved. */
function isOrder(order: unknown): boolean {
  if (order === "random" || order === "entered") return true;
  return (
    Array.isArray(order) &&
    order.every((team) => typeof team === "number" && Number.isInteger(team) && team >= 0)
  );
}
