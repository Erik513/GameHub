import {
  wordBombPromptKinds,
  type WordBombPhoneMode,
  type WordBombPromptKind,
} from "../../business/games/word-bomb/settings";

/** The limits of the line-up: the logic needs two players, the app allows up to twenty people. */
export const wordBombPlayerLimits = { minimum: 2, maximum: 20 } as const;

export function parsePhoneMode(raw: unknown): WordBombPhoneMode | undefined {
  return raw === "passPhone" || raw === "centerPhone" ? raw : undefined;
}

/** The chosen task types as they were saved; undefined when nothing usable was saved. */
export function parseKinds(raw: unknown): readonly WordBombPromptKind[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const kinds = wordBombPromptKinds.filter((kind) => raw.includes(kind));
  return kinds.length > 0 ? kinds : undefined;
}
