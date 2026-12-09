import { IDBFactory } from "fake-indexeddb";
import { expect, it } from "vitest";
import { createImposterGame, defaultImposterSettings } from "../app/imposterGame";
import { IndexedDbImposterCardRepository } from "./indexedDbImposterCardRepository";

it("creates, reopens, edits and removes a custom card without affecting other languages", async () => {
  const factory = new IDBFactory();
  const first = new IndexedDbImposterCardRepository(factory);
  const id = await first.add({ language: "de", word: "  Baum   Haus  ", clue: " Spiele " });
  const english = await first.add({ language: "en", word: "Baum Haus", clue: "" });
  const reopened = new IndexedDbImposterCardRepository(factory);
  expect(await reopened.list()).toEqual([
    { id, language: "de", word: "Baum Haus", clue: "Spiele" },
    { id: english, language: "en", word: "Baum Haus", clue: "" },
  ]);
  expect(await reopened.update(id, { language: "de", word: " Baumhaus ", clue: "" })).toBe(true);
  await reopened.remove(english);
  expect(await reopened.update(english, { language: "en", word: "Tree house", clue: "" })).toBe(
    false,
  );
  const cards = await reopened.list();
  expect(cards).toEqual([{ id, language: "de", word: "Baumhaus", clue: "" }]);

  const options = { ...defaultImposterSettings("de"), hint: true, cardSource: "custom" } as const;
  expect(createImposterGame("A,B,C", { ...options, language: "en" }, () => 0.9, cards)).toBeNull();
  const game = createImposterGame("A,B,C", options, () => 0.9, cards)!;
  game.dispatch({ type: "revealRole", player: "A" });
  expect(game.getSnapshot()).toMatchObject({ reveal: { role: "imposter", clue: null } });
  game.dispatch({ type: "hideRole", player: "A" });
  game.dispatch({ type: "roleSeen", player: "A" });
  game.dispatch({ type: "revealRole", player: "B" });
  expect(game.getSnapshot()).toMatchObject({ reveal: { role: "group", word: "Baumhaus" } });
  game.dispose();
});

it("rejects normalized duplicate words atomically and invalid drafts", async () => {
  const factory = new IDBFactory();
  const first = new IndexedDbImposterCardRepository(factory);
  const second = new IndexedDbImposterCardRepository(factory);
  const cards = await Promise.allSettled([
    first.add({ language: "de", word: "Äpfel", clue: "Obst" }),
    second.add({ language: "de", word: " A\u0308PFEL ", clue: "Baum" }),
  ]);
  expect(cards.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
  const previous = await first.list();
  expect(previous).toHaveLength(1);
  const id = await first.add({ language: "de", word: "Karte", clue: "Spiel" });
  await expect(
    first.update(id, { language: "de", word: " äpfel ", clue: "" }),
  ).rejects.toMatchObject({ name: "ConstraintError" });
  await expect(first.add({ language: "de", word: "  ", clue: "" })).rejects.toThrow(TypeError);
  await expect(first.add({ language: "de", word: "Sonne", clue: " SONNE " })).rejects.toThrow(
    TypeError,
  );
  expect(await first.list()).toEqual([
    ...previous,
    { id, language: "de", word: "Karte", clue: "Spiel" },
  ]);
});

it("uses the custom clue for the same word only in the combined deck", () => {
  const options = { ...defaultImposterSettings("de"), hint: true, cardSource: "combined" as const };
  const words = [{ language: "de", word: " apfel ", clue: "Kuchen" }] as const;
  const drawFirst = () => {
    let calls = 0;
    return () => (calls++ === 0 ? 0 : 0.9);
  };
  const combined = createImposterGame("A,B,C", options, drawFirst(), words)!;
  combined.dispatch({ type: "revealRole", player: "A" });
  expect(combined.getSnapshot()).toMatchObject({ reveal: { role: "imposter", clue: "Kuchen" } });
  combined.dispose();

  const standard = createImposterGame(
    "A,B,C",
    { ...options, cardSource: "standard" },
    drawFirst(),
    words,
  )!;
  standard.dispatch({ type: "revealRole", player: "A" });
  expect(standard.getSnapshot()).toMatchObject({ reveal: { role: "imposter", clue: "Obst" } });
  standard.dispose();
});
