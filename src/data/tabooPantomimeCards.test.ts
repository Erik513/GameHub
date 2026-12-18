import { describe, expect, it } from "vitest";
import { validateCard } from "../business/games/taboo/model";
import { pantomimeCards, pantomimeCategories } from "./tabooPantomimeCards";

describe("the pantomime cards", () => {
  it("are valid mime cards with no forbidden words, unique ids and a German and English version", () => {
    const ids = new Set(pantomimeCards.map((card) => card.id));
    expect(ids.size).toBe(pantomimeCards.length);
    for (const card of pantomimeCards) {
      expect(card.mime).toBe(true);
      expect(validateCard(card).valid).toBe(true);
    }
    for (const language of ["de", "en"] as const) {
      const own = pantomimeCards.filter((card) => card.language === language);
      expect(own.length).toBe(pantomimeCards.length / 2);
      // Every category has enough cards of every difficulty for a long game.
      for (const category of pantomimeCategories)
        for (const difficulty of ["easy", "medium", "hard"] as const)
          expect(
            own.filter((card) => card.categoryId === category.id && card.difficulty === difficulty)
              .length,
          ).toBeGreaterThanOrEqual(5);
      // No term twice in the same language.
      expect(new Set(own.map((card) => card.term.toLowerCase())).size).toBe(own.length);
    }
  });

  it("are rejected when they carry forbidden words, and normal cards still need four", () => {
    const mime = pantomimeCards[0]!;
    expect(validateCard({ ...mime, forbiddenWords: ["a", "", "", ""] }).valid).toBe(false);
    const { mime: ignored, ...plain } = mime;
    void ignored;
    expect(validateCard(plain).valid).toBe(false);
  });
});
