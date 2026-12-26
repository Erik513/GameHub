/** How the card on screen was just rated: it decides the color with which the card leaves. */
export type CardRating = "correct" | "skipped" | "wrong";

let rating: CardRating | null = null;

/** Called with the press that rates a card, before the next card is there. */
export function rateCard(next: CardRating) {
  rating = next;
}

/** The rating of the leaving card, once. */
export function takeRating(): CardRating | null {
  const taken = rating;
  rating = null;
  return taken;
}
