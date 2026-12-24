import { expect, it } from "vitest";
import { allWerewolfSounds, parseWerewolfSounds } from "./werewolfSounds";

it("keeps every sound on unless it was switched off", () => {
  expect(parseWerewolfSounds(undefined)).toEqual(allWerewolfSounds);
  expect(parseWerewolfSounds("broken")).toEqual(allWerewolfSounds);
  expect(parseWerewolfSounds({ roles: false })).toEqual({ ...allWerewolfSounds, roles: false });
});
