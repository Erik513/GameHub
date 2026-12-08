import { describe, expect, it } from "vitest";
import { drawPrompt } from "../business/games/word-bomb/stateMachine";
import { wordBombPromptKinds, wordBombPromptsFor } from "./wordBombPrompts";

describe("Word Bomb prompt packs", () => {
  it.each(["de", "en"] as const)("ships all nine playable prompt kinds in %s", (language) => {
    const prompts = wordBombPromptsFor(language);
    expect(prompts).toHaveLength(175);
    expect(new Set(prompts.map(({ id }) => id)).size).toBe(prompts.length);
    expect(new Set(prompts.map(({ text }) => text.toLocaleLowerCase(language))).size).toBe(
      prompts.length,
    );
    expect(new Set(prompts.map(({ kind }) => kind))).toEqual(new Set(wordBombPromptKinds));

    for (const kind of wordBombPromptKinds) {
      const expected = prompts.filter((prompt) => prompt.kind === kind);
      expect(expected).toHaveLength(kind === "doubleLetters" ? 15 : 20);

      const used: string[] = [];
      for (const expectedPrompt of expected) {
        const prompt = drawPrompt(prompts, [kind], language, used, () => 0)!;
        expect(prompt).toEqual(expectedPrompt);
        used.push(prompt.id);
      }
      expect(drawPrompt(prompts, [kind], language, used, () => 0)).toEqual(expected[0]);
    }

    const otherLanguage = language === "de" ? "en" : "de";
    expect(drawPrompt(prompts, wordBombPromptKinds, otherLanguage, [], () => 0)).toBeUndefined();
  });

  it("uses globally unique IDs across both languages", () => {
    const prompts = [...wordBombPromptsFor("de"), ...wordBombPromptsFor("en")];
    expect(new Set(prompts.map(({ id }) => id)).size).toBe(prompts.length);
  });
});
