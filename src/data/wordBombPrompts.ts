import type { Prompt } from "../business/games/word-bomb/stateMachine";
import germanPrompts from "./wordBomb/de.json";
import englishPrompts from "./wordBomb/en.json";

export { wordBombPromptKinds } from "../business/games/word-bomb/settings";

function withLanguage(cards: typeof germanPrompts, language: Prompt["language"]): Prompt[] {
  return cards.map((card) => {
    if (card.language !== language) throw new Error("Word Bomb prompt is in the wrong language");
    return { ...card, language };
  });
}

const promptsByLanguage = {
  de: withLanguage(germanPrompts, "de"),
  en: withLanguage(englishPrompts, "en"),
};

export function wordBombPromptsFor(language: Prompt["language"]): readonly Prompt[] {
  return promptsByLanguage[language];
}
