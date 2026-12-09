import { expect, it } from "vitest";
import {
  parseImposterCardFile,
  selectNewImposterCards,
  serializeImposterCards,
} from "./cardExchange";

const cards = [
  { word: "Kino", clue: "Film", language: "de" },
  { word: "Pizza", clue: "Italy", language: "en" },
] as const;

it("writes and reads the same cards, without the ids of the storage", () => {
  const text = serializeImposterCards([{ ...cards[0], id: 7 } as never, cards[1]]);
  expect(text).not.toContain('"id"');
  expect(parseImposterCardFile(text)).toEqual(cards);
});

it("cleans the text of an imported card", () => {
  const text = JSON.stringify({
    format: "gamehub-imposter-cards",
    version: 1,
    cards: [{ word: "  Kino ", clue: "Film  noir", language: "de" }],
  });
  expect(parseImposterCardFile(text)).toEqual([
    { word: "Kino", clue: "Film noir", language: "de" },
  ]);
});

it.each([
  "not json",
  "null",
  JSON.stringify({ format: "other", version: 1, cards: [] }),
  JSON.stringify({ format: "gamehub-imposter-cards", version: 2, cards: [] }),
  JSON.stringify({ format: "gamehub-imposter-cards", version: 1, cards: "x" }),
  JSON.stringify({ format: "gamehub-imposter-cards", version: 1, cards: [null] }),
  JSON.stringify({
    format: "gamehub-imposter-cards",
    version: 1,
    cards: [{ word: "Kino", clue: "kino", language: "de" }],
  }),
  JSON.stringify({
    format: "gamehub-imposter-cards",
    version: 1,
    cards: [{ word: "Kino", clue: "Film", language: "fr" }],
  }),
])("rejects a file that is not a valid card file (%s)", (text) => {
  expect(() => parseImposterCardFile(text)).toThrow();
});

it("keeps only new cards: same word in the same language counts as known", () => {
  const incoming = [
    { word: "kino", clue: "Cinema", language: "de" },
    { word: "Kino", clue: "Cinema", language: "en" },
    { word: "Kino", clue: "Again", language: "en" },
    { word: "Haus", clue: "Dach", language: "de" },
  ] as const;
  expect(selectNewImposterCards(incoming, [cards[0]])).toEqual([incoming[1], incoming[3]]);
});
