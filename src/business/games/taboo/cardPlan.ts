/** A race never uses a card twice; every team gets this many spare cards for replacements. */
export const raceSpareCardsPerTeam = 2;

interface RequiredCardsInput {
  readonly mode: "classic" | "race" | "countdown";
  readonly raceTarget: number;
  /** Rounds in which every team plays once; with "unlimited" one card per team is enough to start. */
  readonly roundsPerTeam: number | "unlimited";
  readonly teamCount: number;
}

/**
 * How many cards a game needs to start. A classic game needs one card per turn (with unlimited
 * rounds one per team, the cards are reused later). A race needs the cards of all runs and a few
 * spare ones per team.
 */
export function requiredCards({
  mode,
  raceTarget,
  roundsPerTeam,
  teamCount,
}: RequiredCardsInput): number {
  if (mode === "race") return teamCount * (raceTarget + raceSpareCardsPerTeam);
  // A countdown game has no fixed length; cards may come back, so a few per team are enough.
  if (mode === "countdown") return teamCount * 4;
  return teamCount * (roundsPerTeam === "unlimited" ? 1 : roundsPerTeam);
}
