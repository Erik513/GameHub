import type { GameModule } from "../gameModule";
import { WordBombGame } from "./WordBombGame";

/** Wires the word bomb for the composition root. */
export function createWordBombModule(): GameModule {
  return {
    id: "word-bomb",
    Screen: WordBombGame,
  };
}
