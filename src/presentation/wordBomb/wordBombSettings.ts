import { wordBombPromptKinds, type WordBombPromptKind } from "../../app/wordBombGame";

/** The chosen task types as they were saved; undefined when nothing usable was saved. */
export function parseKinds(raw: unknown): readonly WordBombPromptKind[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const kinds = wordBombPromptKinds.filter((kind) => raw.includes(kind));
  return kinds.length > 0 ? kinds : undefined;
}
