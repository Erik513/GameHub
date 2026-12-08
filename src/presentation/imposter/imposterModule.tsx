import type { GameModule } from "../gameModule";
import { ImposterGame } from "./ImposterGame";

/** Wires Imposter for the composition root. */
export function createImposterModule(): GameModule {
  return {
    id: "imposter",
    Screen: ImposterGame,
  };
}
