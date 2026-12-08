import { expect, it } from "vitest";
import { createWordBomb, transitionWordBomb, drawPrompt, drawFuseSeconds } from "./stateMachine";
const prompt = { id: "one", language: "en" as const, kind: "category", text: "Animals" };
const start = () =>
  transitionWordBomb(createWordBomb("A,B,C")!, {
    type: "start",
    round: 1,
    now: 1000,
    seconds: 15,
    prompt,
  });
it("keeps the exact deadline and starts after an eliminated middle player", () => {
  const a = start();
  const b = transitionWordBomb(a, { type: "pass", round: 1, turn: 0, now: 1500 });
  const exploded = transitionWordBomb(b, { type: "tick", round: 1, now: 16000 });
  const next = transitionWordBomb(exploded, { type: "confirm", round: 1, challenge: false });
  expect(next).toMatchObject({ status: "ready", players: ["A", "C"], active: 1, round: 2 });
  expect(transitionWordBomb(next, { type: "confirm", round: 1, challenge: false })).toBe(next);
});
it("has no pending challenge after undoing the last of multiple passes", () => {
  let s = start();
  s = transitionWordBomb(s, { type: "pass", round: 1, turn: 0, now: 1100 });
  s = transitionWordBomb(s, { type: "pass", round: 1, turn: 1, now: 1200 });
  s = transitionWordBomb(s, { type: "undo", round: 1, turn: 2, now: 1300 });
  const e = transitionWordBomb(s, { type: "tick", round: 1, now: 16000 });
  expect(e).toMatchObject({ active: 1, previous: null });
  expect(transitionWordBomb(e, { type: "confirm", round: 1, challenge: true })).toBe(e);
});
it("draws types first and exhausts the per-type cycle", () => {
  const prompts = [prompt, { ...prompt, id: "two" }, { ...prompt, id: "three", kind: "contains" }];
  const used: string[] = [];
  for (let i = 0; i < 3; i++) {
    const p = drawPrompt(prompts, ["category"], "en", used, () => 0)!;
    used.push(p.id);
  }
  expect(used).toEqual(["one", "two", "one"]);
  let n = 0;
  expect(
    drawPrompt(prompts, ["category", "contains"], "en", [], () => (n++ === 0 ? 0.75 : 0))?.id,
  ).toBe("three");
});
it.each([1, -0.1, NaN, Infinity])("rejects invalid RNG %s", (value) => {
  expect(() => drawFuseSeconds(() => value)).toThrow(RangeError);
  expect(() => drawPrompt([prompt], ["category"], "en", [], () => value)).toThrow(RangeError);
  let n = 0;
  expect(() => drawPrompt([prompt], ["category"], "en", [], () => (n++ === 0 ? 0 : value))).toThrow(
    RangeError,
  );
});
it("rejects duplicate prompt IDs", () => {
  expect(() =>
    drawPrompt([prompt, { ...prompt, text: "Different" }], ["category"], "en", ["one"], () => 0),
  ).toThrow(RangeError);
});
it("rejects malformed cards without drawing", () => {
  for (const bad of [
    { ...prompt, id: "" },
    { ...prompt, kind: "" },
    { ...prompt, text: "" },
    { ...prompt, language: "xx" },
  ])
    expect(() => drawPrompt([bad as typeof prompt], ["category"], "en", [], () => 0)).toThrow(
      RangeError,
    );
});
