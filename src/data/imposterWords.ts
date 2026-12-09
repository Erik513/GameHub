import type { GameHubLanguage } from "../business/settings/languageSettings";
import type { WordPair } from "../business/games/imposter/stateMachine";
import germanWords from "./imposter/de.json";
import englishWords from "./imposter/en.json";

const wordsByLanguage: Record<GameHubLanguage, readonly WordPair[]> = {
  de: germanWords,
  en: englishWords,
};

export function imposterWordsFor(language: GameHubLanguage): readonly WordPair[] {
  return wordsByLanguage[language];
}
