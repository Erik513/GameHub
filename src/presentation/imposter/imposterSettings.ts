import { imposterPlayerLimits } from "../../business/games/imposter/stateMachine";

/** The word giver sits out, so the mode needs one more person than the game itself. */
export const imposterGiverMinimum = imposterPlayerLimits.minimum + 1;

/** Nothing entered yet in the word giver step. */
export const emptyGiverDraft = { giver: "", word: "", clue: "" } as const;
