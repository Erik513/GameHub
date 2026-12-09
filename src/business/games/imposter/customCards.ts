import type { GameHubLanguage } from "../../settings/languageSettings";
import type { WordPair } from "./stateMachine";

export interface ImposterCardDraft extends WordPair {
  readonly language: GameHubLanguage;
}

export interface CustomImposterCard extends ImposterCardDraft {
  readonly id: number;
}

export interface ImposterCardRepository {
  list(): Promise<readonly CustomImposterCard[]>;
  add(card: ImposterCardDraft): Promise<number>;
  update(id: number, card: ImposterCardDraft): Promise<boolean>;
  remove(id: number): Promise<void>;
}

function clean(value: string) {
  return value.normalize("NFC").trim().replace(/\s+/gu, " ");
}

export function imposterWordKey(word: string, language: GameHubLanguage): string {
  return clean(word).toLocaleLowerCase(language);
}

export function validateImposterCard(card: ImposterCardDraft): ImposterCardDraft | null {
  if (
    (card.language !== "de" && card.language !== "en") ||
    typeof card.word !== "string" ||
    typeof card.clue !== "string"
  )
    return null;
  const { language } = card;
  const word = clean(card.word);
  const clue = clean(card.clue);
  return word && imposterWordKey(word, language) !== imposterWordKey(clue, language)
    ? { word, clue, language }
    : null;
}
