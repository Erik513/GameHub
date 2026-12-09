import { imposterWordKey, validateImposterCard, type ImposterCardDraft } from "./customCards";

const format = "gamehub-imposter-cards";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** The own cards as the text of a file that can be imported again, on this or another device. */
export function serializeImposterCards(cards: readonly ImposterCardDraft[]): string {
  return JSON.stringify(
    {
      format,
      version: 1,
      cards: cards.map(({ word, clue, language }) => ({ word, clue, language })),
    },
    null,
    2,
  );
}

/** Reads a card file; a file that is not one of ours or has an invalid card is rejected as a whole. */
export function parseImposterCardFile(text: string): readonly ImposterCardDraft[] {
  const file: unknown = JSON.parse(text);
  if (!isRecord(file) || file.format !== format || file.version !== 1 || !Array.isArray(file.cards))
    throw new TypeError("Unsupported Imposter card file.");
  return file.cards.map((item: unknown) => {
    const card = isRecord(item)
      ? validateImposterCard({
          word: item.word as string,
          clue: item.clue as string,
          language: item.language as ImposterCardDraft["language"],
        })
      : null;
    if (!card) throw new TypeError("Invalid Imposter card.");
    return card;
  });
}

/** The cards that are really new: a word that exists in its language (or comes twice) is left out. */
export function selectNewImposterCards(
  incoming: readonly ImposterCardDraft[],
  existing: readonly ImposterCardDraft[],
): readonly ImposterCardDraft[] {
  const keyOf = (card: ImposterCardDraft) =>
    `${card.language}:${imposterWordKey(card.word, card.language)}`;
  const known = new Set(existing.map(keyOf));
  return incoming.filter((card) => {
    const key = keyOf(card);
    if (known.has(key)) return false;
    known.add(key);
    return true;
  });
}
