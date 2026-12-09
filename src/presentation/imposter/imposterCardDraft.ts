import type { SupportedLanguage } from "../../i18n";

/** What the card editor works with: the texts of one card and its language. */
export interface CardDraft {
  readonly word: string;
  readonly clue: string;
  readonly language: SupportedLanguage;
}
