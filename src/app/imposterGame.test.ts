import { describe, expect, it, vi } from "vitest";
import { createImposterGame, defaultImposterSettings, type ImposterGame } from "./imposterGame";
import { imposterWordsFor } from "../data/imposterWords";

function deal(game: ImposterGame) {
  for (const player of ["A", "B", "C"]) {
    expect(game.dispatch({ type: "revealRole", player })).toBe(true);
    expect(game.dispatch({ type: "hideRole", player })).toBe(true);
    expect(game.dispatch({ type: "roleSeen", player })).toBe(true);
  }
}

describe("Imposter game interface", () => {
  it.each(["de", "en"] as const)("ships 120 unique words with separate clues in %s", (language) => {
    const words = imposterWordsFor(language);
    expect(words).toHaveLength(120);
    expect(new Set(words.map(({ word }) => word.trim().toLocaleLowerCase(language))).size).toBe(
      120,
    );
    for (const { word, clue } of words) {
      expect(word.trim()).not.toBe("");
      expect(clue.trim()).not.toBe("");
      expect(clue.toLocaleLowerCase(language)).not.toBe(word.toLocaleLowerCase(language));
    }

    const game = createImposterGame("A,B,C", defaultImposterSettings(language), () => 0.9)!;
    game.dispatch({ type: "revealRole", player: "B" }); // A is still looking.
    expect(game.getSnapshot()).toMatchObject({ status: "roles", player: "A", reveal: null });
    game.dispatch({ type: "revealRole", player: "A" });
    expect(game.getSnapshot()).toMatchObject({ reveal: { role: "imposter", clue: null } });
    game.dispatch({ type: "hideRole", player: "A" });
    game.dispatch({ type: "roleSeen", player: "A" });
    game.dispatch({ type: "revealRole", player: "B" });
    expect(game.getSnapshot()).toMatchObject({
      reveal: { role: "group", word: words[Math.floor(0.9 * words.length)]!.word },
    });
    game.dispose();
  });

  it("only lets the current player continue after revealing their role", () => {
    const game = createImposterGame(
      "A,B,C",
      { ...defaultImposterSettings("de"), hint: true },
      () => 0.9,
    )!;
    const updated = vi.fn();
    const unsubscribe = game.subscribe(updated);
    expect(game.getSnapshot()).toBe(game.getSnapshot());
    expect(game.dispatch({ type: "roleSeen", player: "A" })).toBe(false);
    expect(game.dispatch({ type: "hideRole", player: "A" })).toBe(false);
    expect(game.dispatch({ type: "revealRole", player: "B" })).toBe(false);
    expect(game.dispatch({ type: "revealRole", player: "A" })).toBe(true);
    expect(game.getSnapshot()).toMatchObject({
      reveal: { role: "imposter" },
      canContinue: true,
    });
    expect(game.getSnapshot()).toHaveProperty("reveal.clue", expect.any(String));
    document.dispatchEvent(new Event("visibilitychange"));
    expect(game.getSnapshot()).toMatchObject({ reveal: { role: "imposter" } });

    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    expect(game.getSnapshot()).toMatchObject({ reveal: null, canContinue: true });
    expect(game.dispatch({ type: "roleSeen", player: "A" })).toBe(true);
    expect(game.getSnapshot()).toMatchObject({ player: "B", reveal: null, canContinue: false });
    game.dispatch({ type: "revealRole", player: "B" });
    window.dispatchEvent(new Event("pagehide"));
    expect(game.getSnapshot()).toMatchObject({ reveal: null });
    expect(updated).toHaveBeenCalledTimes(5);
    unsubscribe();
    game.dispatch({ type: "revealRole", player: "B" });
    game.dispose();
    game.dispose();
    expect(game.getSnapshot()).toMatchObject({ reveal: null });
    expect(game.dispatch({ type: "roleSeen", player: "B" })).toBe(false);
    expect(updated).toHaveBeenCalledTimes(5);
  });

  it("keeps secret votes private until the end", () => {
    const game = createImposterGame("A,B,C", defaultImposterSettings("en"), () => 0.9)!;
    deal(game);
    expect(game.getSnapshot()).toMatchObject({
      status: "hints",
      round: 1,
      speakingOrder: ["C", "A", "B"],
    });
    const act = game.dispatch;
    act({ type: "vote", round: 1 });
    act({ type: "voteMode", round: 1, mode: "secret" });
    expect(game.getSnapshot()).toMatchObject({
      status: "vote",
      voter: "C",
      candidates: ["A", "B"],
    });
    expect(act({ type: "ballot", round: 1, voter: "C", candidate: "C" })).toBe(false);
    act({ type: "ballot", round: 1, voter: "C", candidate: "A" });
    expect(game.getSnapshot()).toMatchObject({ voter: "A" });
    expect(game.getSnapshot()).not.toHaveProperty("votes");
    expect(act({ type: "ballot", round: 1, voter: "C", candidate: "B" })).toBe(false);
    act({ type: "ballot", round: 1, voter: "A", candidate: "B" });
    act({ type: "ballot", round: 1, voter: "B", candidate: "A" });
    expect(game.getSnapshot()).toMatchObject({ status: "guess", imposter: "A" });
    expect(game.getSnapshot()).not.toHaveProperty("word");
    expect(game.getSnapshot()).not.toHaveProperty("vote");
    act({ type: "guess", correct: false });
    expect(game.getSnapshot()).toMatchObject({
      status: "finished",
      imposterWon: false,
      groupWinners: ["B", "C"],
      vote: { mode: "secret" },
    });
    expect(game.getSnapshot()).toHaveProperty("word", expect.any(String));
    expect(act({ type: "guess", correct: true })).toBe(false);
    game.dispose();
  });

  it("supports the table result and does not invent vote totals", () => {
    const game = createImposterGame("A,B,C", defaultImposterSettings("de"), () => 0.9)!;
    deal(game);
    game.dispatch({ type: "vote", round: 1 });
    expect(game.getSnapshot()).toMatchObject({
      status: "vote",
      voter: null,
      candidates: ["A", "B", "C"],
    });
    game.dispatch({ type: "voteMode", round: 1, mode: "table" });
    game.dispatch({ type: "tableResult", round: 1, accused: "B" });
    game.dispatch({ type: "guess", correct: false });
    expect(game.getSnapshot()).toMatchObject({
      status: "finished",
      imposterWon: true,
      vote: { mode: "table", accused: "B" },
    });
    game.dispose();
  });

  it("rejects invalid setup before starting a game", () => {
    const defaults = defaultImposterSettings("de");
    const untouched = vi.fn(() => 0);
    expect(createImposterGame("A,a,B", defaults, untouched)).toBeNull();
    expect(
      createImposterGame("A,B,C", { ...defaults, language: "xx" } as never, untouched),
    ).toBeNull();
    expect(untouched).not.toHaveBeenCalled();
    expect(createImposterGame("A,B,C", defaults, () => 1)).toBeNull();
    let calls = 0;
    expect(createImposterGame("A,B,C", defaults, () => (calls++ === 0 ? 0 : NaN))).toBeNull();
  });
});

it("covers the card when the player goes on while it is still open", () => {
  const game = createImposterGame("A,B,C", defaultImposterSettings("en"), () => 0.9)!;
  game.dispatch({ type: "revealRole", player: "A" });
  expect(game.dispatch({ type: "roleSeen", player: "A" })).toBe(true);
  expect(game.getSnapshot()).toMatchObject({ player: "B", reveal: null, canContinue: false });
  game.dispose();
});

it("goes back to the card before, covered, and lets a player who has looked go on", () => {
  const game = createImposterGame("A,B,C", defaultImposterSettings("en"), () => 0.9)!;
  expect(game.dispatch({ type: "roleBack", player: "A" })).toBe(false);
  game.dispatch({ type: "revealRole", player: "A" });
  game.dispatch({ type: "roleSeen", player: "A" });
  game.dispatch({ type: "revealRole", player: "B" });
  expect(game.dispatch({ type: "roleBack", player: "B" })).toBe(true);
  expect(game.getSnapshot()).toMatchObject({
    player: "A",
    reveal: null,
    canContinue: true,
    canGoBack: false,
  });
  expect(game.dispatch({ type: "roleSeen", player: "A" })).toBe(true);
  expect(game.getSnapshot()).toMatchObject({ player: "B", reveal: null, canGoBack: true });
  game.dispose();
});

it("takes the vote of the person before back, so they can vote again", () => {
  const game = createImposterGame("A,B,C", defaultImposterSettings("en"), () => 0.9)!;
  for (const player of ["A", "B", "C"]) {
    game.dispatch({ type: "revealRole", player });
    game.dispatch({ type: "roleSeen", player });
  }
  game.dispatch({ type: "vote", round: 1 });
  game.dispatch({ type: "voteMode", round: 1, mode: "secret" });
  // Called by mistake: back to the same hint round.
  expect(game.dispatch({ type: "voteBack", round: 1, voter: "C" })).toBe(true);
  expect(game.getSnapshot()).toMatchObject({ status: "vote", mode: null });
  expect(game.dispatch({ type: "voteBack", round: 1, voter: null })).toBe(true);
  expect(game.getSnapshot()).toMatchObject({ status: "hints", round: 1 });
  game.dispatch({ type: "vote", round: 1 });
  game.dispatch({ type: "voteMode", round: 1, mode: "secret" });
  game.dispatch({ type: "ballot", round: 1, voter: "C", candidate: "B" });
  expect(game.getSnapshot()).toMatchObject({ voter: "A" });
  expect(game.dispatch({ type: "voteBack", round: 1, voter: "A" })).toBe(true);
  expect(game.getSnapshot()).toMatchObject({ voter: "C" });
  game.dispose();
});

describe("Imposter with a word thought up for the round", () => {
  it("uses the given word and clue and never a card", () => {
    const game = createImposterGame(
      "A\nB\nC",
      { ...defaultImposterSettings("en"), hint: true },
      () => 0,
      [],
      { word: "  Lighthouse ", clue: "Sea" },
    )!;
    const seen: unknown[] = [];
    for (const player of ["A", "B", "C"]) {
      game.dispatch({ type: "revealRole", player });
      seen.push(game.getSnapshot().status === "roles" ? game.getSnapshot() : null);
      game.dispatch({ type: "hideRole", player });
      game.dispatch({ type: "roleSeen", player });
    }
    const reveals = seen.map(
      (view) => (view as { reveal: { role: string; word?: string } }).reveal,
    );
    expect(reveals.filter((reveal) => reveal.role === "group")).toEqual([
      { role: "group", word: "Lighthouse" },
      { role: "group", word: "Lighthouse" },
    ]);
    game.dispose();
  });

  it("needs a word, and a clue that differs from it when the imposter gets one", () => {
    const withClue = { ...defaultImposterSettings("en"), hint: true };
    const given = (settings: typeof withClue, word: string, clue: string) =>
      createImposterGame("A\nB\nC", settings, () => 0, [], { word, clue });
    expect(given(withClue, "", "Sea")).toBeNull();
    expect(given(withClue, "Lighthouse", "")).toBeNull();
    expect(given(withClue, "Sea", "sea")).toBeNull();
    expect(given(withClue, "Lighthouse", "Sea")).not.toBeNull();
    expect(given(defaultImposterSettings("en"), "Lighthouse", "")).not.toBeNull();
    expect(given(defaultImposterSettings("en"), " ", "")).toBeNull();
  });
});
