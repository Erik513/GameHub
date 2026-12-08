import { expect, it } from "vitest";
import { createWordBomb, drawFuseSeconds, drawPrompt, transitionWordBomb } from "./stateMachine";

const prompt = { id: "animals", language: "en", kind: "category", text: "Animals" } as const;

it("validates the initial setup and keeps the fuse range inclusive", () => {
  expect(createWordBomb("Ada, ada")).toBeNull();
  const initial = createWordBomb("Ada, Bea")!;
  expect(drawFuseSeconds(() => 0)).toBe(15);
  expect(drawFuseSeconds(() => 0.999)).toBe(45);
  expect(
    transitionWordBomb(initial, { type: "start", round: 1, now: 0, seconds: 46, prompt }),
  ).toBe(initial);
  const running = transitionWordBomb(initial, {
    type: "start",
    round: 1,
    now: 0,
    seconds: 15,
    prompt,
  });
  expect(transitionWordBomb(running, { type: "tick", round: 1, now: NaN })).toBe(running);
  expect(transitionWordBomb(running, { type: "tick", round: 1, now: 14999 })).toBe(running);
});

it("resolves the deadline before a pass and accepts a challenge in the final", () => {
  const initial = createWordBomb("Ada, Bea")!;
  const start = transitionWordBomb(initial, {
    type: "start",
    round: 1,
    now: 0,
    seconds: 15,
    prompt,
  });
  const pass = transitionWordBomb(start, { type: "pass", round: 1, turn: 0, now: 1 });
  expect(transitionWordBomb(pass, { type: "pass", round: 1, turn: 0, now: 2 })).toBe(pass);
  const explosion = transitionWordBomb(pass, { type: "pass", round: 1, turn: 1, now: 15000 });
  expect(explosion).toMatchObject({ status: "exploded", active: 1 });
  expect(
    transitionWordBomb(explosion, { type: "confirm", round: 1, challenge: true }),
  ).toMatchObject({ status: "finished", winner: "Bea" });
});

it("undoes just once and excludes stale ticks and invalid challenges", () => {
  const start = transitionWordBomb(createWordBomb("Ada, Bea, Cam")!, {
    type: "start",
    round: 1,
    now: 0,
    seconds: 15,
    prompt,
  });
  const pass = transitionWordBomb(start, { type: "pass", round: 1, turn: 0, now: 1 });
  const undo = transitionWordBomb(pass, { type: "undo", round: 1, turn: 1, now: 2 });
  expect(transitionWordBomb(undo, { type: "undo", round: 1, turn: 2, now: 3 })).toBe(undo);
  const explosion = transitionWordBomb(undo, { type: "tick", round: 1, now: 15000 });
  expect(transitionWordBomb(explosion, { type: "confirm", round: 1, challenge: true })).toBe(
    explosion,
  );
  const next = transitionWordBomb(explosion, { type: "confirm", round: 1, challenge: false });
  expect(next).toMatchObject({ status: "ready", players: ["Bea", "Cam"], active: 0 });
  expect(transitionWordBomb(next, { type: "tick", round: 1, now: 50000 })).toBe(next);
});

it("filters prompts and exhausts fresh cards first", () => {
  const other = { ...prompt, id: "cities" };
  expect(drawPrompt([prompt, other], ["category"], "en", [prompt.id], () => 0)).toBe(other);
  expect(drawPrompt([prompt], ["category"], "de", [], () => 0)).toBeUndefined();
});
