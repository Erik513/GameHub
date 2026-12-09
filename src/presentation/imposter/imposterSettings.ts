/** The logic needs three players, more than twelve make the hint rounds drag. */
export const imposterPlayerLimits = { minimum: 3, maximum: 12 } as const;

/** The word giver sits out, so the mode needs one more person than the game itself. */
export const imposterGiverMinimum = imposterPlayerLimits.minimum + 1;
