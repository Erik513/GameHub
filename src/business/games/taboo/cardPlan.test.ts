import { describe, expect, it } from "vitest";
import { raceSpareCardsPerTeam, requiredCards } from "./cardPlan";

describe("requiredCards", () => {
  it("needs one card per turn in a classic game", () => {
    expect(requiredCards({ mode: "classic", raceTarget: 5, roundsPerTeam: 3, teamCount: 2 })).toBe(
      6,
    );
    expect(requiredCards({ mode: "classic", raceTarget: 5, roundsPerTeam: 10, teamCount: 3 })).toBe(
      30,
    );
  });

  it("needs only one card per team to start when the rounds are unlimited", () => {
    expect(
      requiredCards({ mode: "classic", raceTarget: 5, roundsPerTeam: "unlimited", teamCount: 4 }),
    ).toBe(4);
  });

  it("needs the cards of all runs plus spare cards per team in a race", () => {
    expect(requiredCards({ mode: "race", raceTarget: 5, roundsPerTeam: 1, teamCount: 3 })).toBe(
      3 * (5 + raceSpareCardsPerTeam),
    );
  });
});
