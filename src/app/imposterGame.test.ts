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

  it("keeps secret votes private before resolution and follows a final tie into a runoff", () => {
    const game = createImposterGame("A,B,C", defaultImposterSettings("en"), () => 0.9)!;
    deal(game);
    expect(game.getSnapshot()).toMatchObject({
      status: "hints",
      round: 1,
      speakingOrder: ["C", "A", "B"],
    });
    const act = game.dispatch;
    act({ type: "vote", round: 1 });
    act({ type: "voteMode", kind: "early", mode: "secret" });
    expect(game.getSnapshot()).toMatchObject({
      status: "vote",
      voter: "C",
      candidates: ["A", "B"],
      lastVote: null,
    });
    expect(act({ type: "ballot", kind: "early", voter: "C", candidate: "C" })).toBe(false);
    act({ type: "ballot", kind: "early", voter: "C", candidate: "A" });
    expect(game.getSnapshot()).toMatchObject({ voter: "A", lastVote: null });
    expect(game.getSnapshot()).not.toHaveProperty("votes");
    expect(act({ type: "ballot", kind: "early", voter: "C", candidate: "B" })).toBe(false);
    act({ type: "ballot", kind: "early", voter: "A", candidate: "B" });
    act({ type: "ballot", kind: "early", voter: "B", candidate: "C" });
    expect(game.getSnapshot()).toMatchObject({
      status: "hints",
      round: 2,
      lastVote: { kind: "early", leaders: ["A", "B", "C"] },
    });
    act({ type: "continue", round: 2 });
    expect(act({ type: "continue", round: 3 })).toBe(false);
    act({ type: "vote", round: 3 });
    act({ type: "voteMode", kind: "final", mode: "secret" });
    act({ type: "ballot", kind: "final", voter: "C", candidate: "A" });
    act({ type: "ballot", kind: "final", voter: "A", candidate: "B" });
    act({ type: "ballot", kind: "final", voter: "B", candidate: "C" });
    expect(game.getSnapshot()).toMatchObject({
      status: "vote",
      kind: "runoff",
      lastVote: {
        kind: "final",
        totals: [
          { candidate: "A", votes: 1 },
          { candidate: "B", votes: 1 },
          { candidate: "C", votes: 1 },
        ],
      },
    });
    act({ type: "voteMode", kind: "runoff", mode: "secret" });
    act({ type: "ballot", kind: "runoff", voter: "C", candidate: "A" });
    act({ type: "ballot", kind: "runoff", voter: "A", candidate: "B" });
    act({ type: "ballot", kind: "runoff", voter: "B", candidate: "A" });
    expect(game.getSnapshot()).toMatchObject({ status: "guess", imposter: "A" });
    expect(game.getSnapshot()).not.toHaveProperty("word");
    act({ type: "guess", correct: false });
    expect(game.getSnapshot()).toMatchObject({
      status: "finished",
      winner: "group",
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
    game.dispatch({ type: "voteMode", kind: "early", mode: "table" });
    game.dispatch({ type: "tableResult", kind: "early", leaders: ["B"] });
    expect(game.getSnapshot()).toMatchObject({
      status: "finished",
      winner: "imposter",
      lastVote: { leaders: ["B"], totals: null },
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
  game.dispatch({ type: "voteMode", kind: "early", mode: "secret" });
  // Called by mistake: back to the same hint round.
  expect(game.dispatch({ type: "voteBack", kind: "early", voter: "C" })).toBe(true);
  expect(game.getSnapshot()).toMatchObject({ status: "vote", mode: null });
  expect(game.dispatch({ type: "voteBack", kind: "early", voter: null })).toBe(true);
  expect(game.getSnapshot()).toMatchObject({ status: "hints", round: 1 });
  game.dispatch({ type: "vote", round: 1 });
  game.dispatch({ type: "voteMode", kind: "early", mode: "secret" });
  game.dispatch({ type: "ballot", kind: "early", voter: "C", candidate: "B" });
  expect(game.getSnapshot()).toMatchObject({ voter: "A", canGoBack: true });
  expect(game.dispatch({ type: "voteBack", kind: "early", voter: "A" })).toBe(true);
  expect(game.getSnapshot()).toMatchObject({ voter: "C", canGoBack: true });
  game.dispose();
});
