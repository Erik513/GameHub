import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createWordBombGame,
  defaultWordBombSettings,
  toggleWordBombKind,
  type WordBombGame,
} from "./wordBombGame";
import type { WordBombRuntime } from "../infrastructure/wordBombRuntime";

function fakeRuntime() {
  let now = 0;
  let wake: () => void = () => undefined;
  const cancel = vi.fn();
  const offWake = vi.fn();
  const schedule = vi.fn<WordBombRuntime["schedule"]>(() => cancel);
  const runtime: WordBombRuntime = {
    now: () => now,
    random: vi.fn(() => 0),
    schedule,
    onWake(callback) {
      wake = callback;
      return offWake;
    },
  };
  return {
    runtime,
    schedule,
    cancel,
    offWake,
    time(value: number) {
      now = value;
    },
    wake: () => wake(),
  };
}

function running(game: WordBombGame) {
  const view = game.getSnapshot();
  if (view.status !== "running") throw new Error("Expected a running round");
  return view;
}

describe("Word Bomb game interface", () => {
  afterEach(() => vi.useRealTimers());

  it("uses the ordered line-up, defaults and single remaining prompt kind", () => {
    const defaults = defaultWordBombSettings("en");
    expect(defaults.kinds).toHaveLength(9);
    expect(defaults.phoneMode).toBe("passPhone");
    const rules = {
      ...defaults,
      kinds: ["rhymesWith"] as const,
      phoneMode: "centerPhone" as const,
    };
    expect(toggleWordBombKind(rules, "rhymesWith")).toBe(rules);
    const changed = toggleWordBombKind(rules, "contains");
    expect(changed.kinds).toEqual(["contains", "rhymesWith"]);
    expect(toggleWordBombKind(changed, "contains").kinds).toEqual(["rhymesWith"]);
    const { runtime } = fakeRuntime();
    expect(createWordBombGame("A,a", rules, runtime)).toBeNull();
    expect(createWordBombGame("A,B", { ...rules, kinds: [] }, runtime)).toBeNull();
    expect(
      createWordBombGame("A,B", { ...rules, kinds: ["category", "category"] }, runtime),
    ).toBeNull();

    const game = createWordBombGame("C,A,B", rules, runtime)!;
    expect(game.getSnapshot()).toMatchObject({
      status: "ready",
      activePlayer: "C",
      players: ["C", "A", "B"],
    });
    expect(game.dispatch({ type: "start", round: 1 })).toBe(true);
    expect(running(game).prompt).toMatchObject({ language: "en", kind: "rhymesWith" });
    expect(running(game)).not.toHaveProperty("deadline");
    expect(game.dispatch({ type: "start", round: 1 })).toBe(false);
    expect(runtime.random).toHaveBeenCalledTimes(4);
    game.dispose();
  });

  it("draws who begins a match and keeps the seats", () => {
    const { runtime } = fakeRuntime();
    const last = { ...runtime, random: () => 0.99 };
    const game = createWordBombGame("A,B,C", defaultWordBombSettings("en"), last)!;
    expect(game.getSnapshot()).toMatchObject({ activePlayer: "C", players: ["A", "B", "C"] });
    game.dispose();
  });

  it("finishes a three-player game and awards the final win after a challenge", () => {
    const clock = fakeRuntime();
    const game = createWordBombGame("A,B,C", defaultWordBombSettings("de"), clock.runtime)!;
    const updated = vi.fn();
    const unsubscribe = game.subscribe(updated);
    expect(game.getSnapshot()).toBe(game.getSnapshot());
    expect(game.dispatch({ type: "start", round: 1 })).toBe(true);
    const first = running(game);
    const pass = { type: "pass", round: first.round, turn: first.turn } as const;
    expect(game.dispatch(pass)).toBe(true);
    expect(game.dispatch(pass)).toBe(false);
    const second = running(game);
    expect(second.activePlayer).toBe("B");
    expect(second.prompt).toBe(first.prompt);
    expect(game.dispatch({ type: "undo", round: 1, turn: second.turn })).toBe(true);
    expect(running(game).canUndo).toBe(false);
    expect(clock.schedule).toHaveBeenCalledTimes(1);

    clock.time(15_000);
    clock.wake();
    clock.wake();
    expect(updated).toHaveBeenCalledTimes(4);
    expect(game.getSnapshot()).toMatchObject({
      status: "exploded",
      activePlayer: "A",
      challengePlayer: null,
    });
    expect(game.dispatch({ type: "confirm", round: 1, challenge: true })).toBe(false);
    game.dispatch({ type: "confirm", round: 1, challenge: false });
    expect(game.getSnapshot()).toMatchObject({
      status: "ready",
      round: 2,
      activePlayer: "B",
      lastElimination: { player: "A", round: 1, challenged: false },
    });

    unsubscribe();
    game.dispatch({ type: "start", round: 2 });
    expect(running(game).prompt.id).not.toBe(first.prompt.id);
    clock.schedule.mock.calls[0]![0]();
    expect(running(game).activePlayer).toBe("B");
    game.dispatch({ type: "pass", round: 2, turn: 0 });
    clock.time(30_000);
    clock.schedule.mock.calls[1]![0]();
    expect(game.getSnapshot()).toMatchObject({
      status: "exploded",
      activePlayer: "C",
      challengePlayer: "B",
    });
    expect(game.dispatch({ type: "confirm", round: 1, challenge: true })).toBe(false);
    game.dispatch({ type: "confirm", round: 2, challenge: true });
    expect(game.getSnapshot()).toMatchObject({
      status: "finished",
      winner: "C",
      lastElimination: { player: "B", round: 2, challenged: true },
    });
    expect(updated).toHaveBeenCalledTimes(5);
    game.dispose();
  });

  it("rearms an early callback and prevents updates after disposal", () => {
    const clock = fakeRuntime();
    const game = createWordBombGame("A,B", defaultWordBombSettings("de"), clock.runtime)!;
    game.dispatch({ type: "start", round: 1 });
    clock.time(2_000);
    clock.schedule.mock.calls[0]![0]();
    expect(clock.schedule.mock.calls[1]![1]).toBe(13_000);
    const prior = game.getSnapshot();
    game.dispose();
    game.dispose();
    clock.time(16_000);
    clock.wake();
    clock.schedule.mock.calls[1]![0]();
    expect(game.getSnapshot()).toBe(prior);
    expect(game.dispatch({ type: "pass", round: 1, turn: 0 })).toBe(false);
    expect(clock.cancel).toHaveBeenCalledTimes(1);
    expect(clock.offWake).toHaveBeenCalledTimes(1);
  });

  it("rechecks the absolute deadline when the browser page resumes", () => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
    vi.spyOn(Math, "random").mockReturnValue(0);
    const game = createWordBombGame("A,B", defaultWordBombSettings("de"))!;
    game.dispatch({ type: "start", round: 1 });
    vi.setSystemTime(16_000);
    expect(running(game).activePlayer).toBe("A");
    window.dispatchEvent(new Event("pageshow"));
    expect(game.getSnapshot()).toMatchObject({ status: "exploded", activePlayer: "A" });
    game.dispose();
    expect(vi.getTimerCount()).toBe(0);
  });
});
