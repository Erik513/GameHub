import type { Prompt } from "./stateMachine";

export const wordBombPromptKinds = [
  "category",
  "startsWith",
  "endsWith",
  "contains",
  "rhymesWith",
  "oppositeOf",
  "startsWithEither",
  "doubleLetters",
  "commonTrait",
] as const;

export type WordBombPromptKind = (typeof wordBombPromptKinds)[number];
export type WordBombPhoneMode = "passPhone" | "centerPhone";

export interface WordBombSettings {
  readonly phoneMode: WordBombPhoneMode;
  readonly language: Prompt["language"];
  readonly kinds: readonly WordBombPromptKind[];
}

export function defaultWordBombSettings(language: Prompt["language"]): WordBombSettings {
  return { phoneMode: "passPhone", language, kinds: wordBombPromptKinds };
}

export function toggleWordBombKind(
  settings: WordBombSettings,
  kind: WordBombPromptKind,
): WordBombSettings {
  const selected = settings.kinds.includes(kind);
  if (selected && settings.kinds.length === 1) return settings;
  const kinds = wordBombPromptKinds.filter((option) =>
    option === kind ? !selected : settings.kinds.includes(option),
  );
  return { ...settings, kinds };
}

/** The bomb needs two people; the app takes up to twenty. */
export const wordBombPlayerLimits = { minimum: 2, maximum: 20 } as const;
