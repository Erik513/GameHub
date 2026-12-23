import { createContext } from "react";

/** Told by the card as soon as a player has turned it over: until then the deal does not go on. */
export const RoleSeenContext = createContext<(player: string) => void>(() => undefined);
