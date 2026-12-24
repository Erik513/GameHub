import { createContext } from "react";

/** Which groups of Werewolf sounds the narrator wants to hear. The mute button still silences all of them. */
export interface WerewolfSounds {
  /** The background scene of day and night. */
  readonly ambience: boolean;
  /** The sounds of single roles, for example the howl of the wolves or the shot of the hunter. */
  readonly roles: boolean;
  /** The signals for day, night and death. */
  readonly signals: boolean;
}

export const allWerewolfSounds: WerewolfSounds = { ambience: true, roles: true, signals: true };

export const WerewolfSoundsContext = createContext<WerewolfSounds>(allWerewolfSounds);

/** Reads a saved value; everything that is not switched off explicitly is on. */
export function parseWerewolfSounds(value: unknown): WerewolfSounds {
  const saved = (typeof value === "object" && value !== null ? value : {}) as Record<
    string,
    unknown
  >;
  return {
    ambience: saved.ambience !== false,
    roles: saved.roles !== false,
    signals: saved.signals !== false,
  };
}
