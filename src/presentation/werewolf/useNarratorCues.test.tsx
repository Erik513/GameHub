import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { WerewolfState } from "../../business/games/werewolf/stateMachine";
import { FeedbackProvider } from "../game-kit";
import { useNarratorCues } from "./useNarratorCues";
import { allWerewolfSounds, WerewolfSoundsContext, type WerewolfSounds } from "./werewolfSounds";

// The announcement needs a whole game; here Anna has died unless a test says otherwise.
vi.mock("../../business/games/werewolf/stateMachine", () => ({
  werewolfAnnouncement: (state: { dead?: readonly string[] }) =>
    (state.dead ?? ["Anna"]).map((name) => ({ name })),
}));

// Only the fields the cues look at.
const at = (status: string, night = 1) =>
  ({ status, night, announcement: [], log: [] }) as unknown as WerewolfState;

// The result of a vote: the people who left are entered in the history, and the day goes on.
const outAt = (...names: string[]) =>
  ({
    ...at("day"),
    history: names.map((player) => ({ kind: "death", phase: "exile", night: 1, player })),
  }) as unknown as WerewolfState;

interface Props {
  readonly state: WerewolfState;
  readonly step?: {
    readonly waiting?: boolean;
    readonly called?: "wolf" | "cupid" | "bodyguard" | "nightGuest" | "drunk" | "lovers" | "seer";
    readonly decided?: readonly (
      "seer" | "bodyguard" | "cupid" | "drunk" | "nightGuest" | "wolf"
    )[];
    readonly loop?: "bottles" | "brew" | "keys" | "magic" | null;
    readonly position?: number;
    readonly shot?: boolean;
    readonly shotDead?: number;
  };
}

function run(sounds: WerewolfSounds = allWerewolfSounds) {
  const player = {
    canVibrate: false,
    play: vi.fn(),
    ambience: vi.fn(),
    loop: vi.fn(),
    setVolume: vi.fn(),
    vibrate: vi.fn(),
    fadeOut: vi.fn(),
  };
  const hook = renderHook(({ state, step }: Props) => useNarratorCues(state, step), {
    initialProps: { state: at("roles"), step: {} },
    wrapper: ({ children }: { children: ReactNode }) => (
      <WerewolfSoundsContext.Provider value={sounds}>
        <FeedbackProvider player={player}>{children}</FeedbackProvider>
      </WerewolfSoundsContext.Provider>
    ),
  });
  const go = (state: WerewolfState, step?: Props["step"]) =>
    act(() => hook.rerender({ state, step: step ?? {} }));
  const cues = () => player.play.mock.calls.map(([cue]) => cue as string);
  const close = () => act(() => hook.result.current.closeVeil());
  const ambience = () => player.ambience.mock.lastCall?.[0] as string | null;
  const loop = () => player.loop.mock.lastCall?.[0] as string | null;
  const view = () => hook.result.current.veil;
  return { ambience, close, cues, go, hook, loop, player, unmount: () => hook.unmount(), view };
}

describe("useNarratorCues", () => {
  it("is heard when the night falls and the day comes, but not on the way back", () => {
    const { cues, go, hook, player } = run();
    go(at("attack"));
    expect(cues()).toEqual(["night"]);
    // A moment after the scene has appeared.
    expect(player.play.mock.lastCall).toEqual(["night", 2.5]);
    expect(hook.result.current.veil?.time).toBe("night");
    go(at("day"));
    expect(cues()).toEqual(["night", "day"]);
    player.play.mockClear();
    go(at("attack"));
    expect(cues()).toEqual([]);
    expect(hook.result.current.veil).toBeNull();
    // Forward again: the sunrise was heard already.
    go(at("day"));
    expect(cues()).toEqual([]);
  });

  it("howls once a night when the werewolves are called, after the scene of the nightfall", () => {
    const { close, cues, go } = run();
    go(at("wolves"), { called: "wolf" });
    expect(cues()).toEqual(["night"]);
    close();
    expect(cues()).toEqual(["night", "howl"]);
    go(at("witch"));
    go(at("wolves"), { called: "wolf" });
    expect(cues()).toEqual(["night", "howl"]);
    go(at("wolves", 2), { called: "wolf" });
    close();
    expect(cues().filter((cue) => cue === "howl")).toHaveLength(2);
  });

  it("has its own sound for single calls and none for the others", () => {
    const { close, cues, go } = run();
    go(at("cupid"), { called: "cupid" });
    close();
    go(at("seer"), { called: "seer" });
    close();
    go(at("drunkReveal"), { called: "drunk" });
    close();
    // The bottles are a repeating sound, not a cue of their own.
    expect(cues()).toEqual(["night"]);
  });

  it("shoots Cupid's arrows only once the lovers are chosen and plays their harp when they wake", () => {
    const { close, cues, go } = run();
    go(at("cupid"), { called: "cupid" });
    close();
    expect(cues()).toEqual(["night"]);
    go(at("cupid"), { called: "cupid", decided: ["cupid"] });
    go(at("lovers"), { called: "lovers", decided: ["cupid"] });
    close();
    expect(cues()).toEqual(["night", "arrows", "love"]);
  });

  it("growls once the wolves have chosen and gulps once the drunk has seen his role", () => {
    const { close, cues, go } = run();
    go(at("attack"), { called: "wolf" });
    close();
    go(at("attack"), { called: "wolf", decided: ["wolf"] });
    go(at("drunkReveal"), { called: "drunk" });
    close();
    go(at("drunkReveal"), { called: "drunk", decided: ["drunk"] });
    expect(cues()).toEqual(["night", "howl", "attack", "swallow"]);
  });

  it("lets the cauldron run until the witch has decided", () => {
    const { close, go, loop, unmount, player } = run();
    go(at("witch"), { loop: "brew" });
    expect(loop()).toBeNull();
    close();
    expect(loop()).toBe("brew");
    go(at("witch"), { loop: null });
    expect(loop()).toBeNull();
    go(at("magician"), { loop: "magic" });
    expect(loop()).toBe("magic");
    unmount();
    expect(player.loop.mock.lastCall?.[0]).toBeNull();
  });

  it("closes the door only once the person is chosen", () => {
    const { close, cues, go } = run();
    go(at("bodyguard"), { called: "bodyguard" });
    close();
    expect(cues()).toEqual(["night"]);
    go(at("bodyguard"), { called: "bodyguard", decided: ["bodyguard"] });
    go(at("nightGuest"), { called: "nightGuest", decided: ["bodyguard"] });
    expect(cues()).toEqual(["night", "door"]);
    go(at("nightGuest"), { called: "nightGuest", decided: ["bodyguard", "nightGuest"] });
    expect(cues()).toEqual(["night", "door", "door"]);
  });

  it("stays silent when the narrator goes back from a role that has not decided", () => {
    const { close, cues, go, player } = run();
    go(at("wolves"), { called: "seer" });
    close();
    go(at("bodyguard"), { called: "bodyguard" });
    close();
    player.play.mockClear();
    go(at("wolves"), { called: "seer" });
    close();
    expect(cues()).toEqual([]);
  });

  it("wakes a role and hears its choice again after the way back", () => {
    const { close, cues, go, player } = run();
    const seer = { called: "seer", position: 1 } as const;
    const guard = { called: "bodyguard", position: 2 } as const;
    const chosen = { ...guard, decided: ["bodyguard"], position: 3 } as const;
    go(at("wolves"), seer);
    close();
    go(at("bodyguard"), guard);
    close();
    go(at("bodyguard"), chosen);
    player.play.mockClear();
    go(at("wolves"), seer);
    expect(cues()).toEqual([]);
    go(at("bodyguard"), guard);
    go(at("bodyguard"), chosen);
    expect(cues()).toEqual(["door"]);
    // Taken back and confirmed again on the same page.
    go(at("bodyguard"), { ...guard, position: 3 });
    go(at("bodyguard"), chosen);
    expect(cues()).toEqual(["door", "door"]);
  });

  it("wakes the role again that was up when the view was opened", () => {
    const { close, cues, go } = run();
    go(at("witch"), { called: "wolf", position: 5 });
    close();
    go(at("wolves"), { called: "seer", position: 4 });
    close();
    go(at("witch"), { called: "wolf", position: 5 });
    expect(cues().filter((cue) => cue === "howl")).toHaveLength(2);
  });

  it("plays nothing on the way back, also when the view was opened further on", () => {
    const { close, cues, go, player } = run();
    // What was heard up to here is forgotten on the way back.
    go(at("witch"), { called: "wolf", decided: ["bodyguard", "seer"], position: 5 });
    close();
    player.play.mockClear();
    go(at("wolves"), { called: "seer", decided: ["bodyguard", "seer"], position: 4 });
    close();
    expect(cues()).toEqual([]);
    go(at("witch"), { called: "wolf", decided: ["bodyguard", "seer"], position: 5 });
    expect(cues()).toEqual(["howl"]);
  });

  it("fades the sounds of a role when the narrator leaves it, before the next one starts", () => {
    const { close, go, player } = run();
    go(at("wolves"), { called: "wolf" });
    close();
    player.fadeOut.mockClear();
    player.play.mockClear();
    go(at("wolves"), { called: "wolf", decided: ["wolf"] });
    expect(player.fadeOut).not.toHaveBeenCalled();
    go(at("wolves"), { called: "seer", decided: ["wolf", "seer"] });
    expect(player.fadeOut).toHaveBeenCalledTimes(1);
    expect(player.fadeOut.mock.calls[0]![0]).toEqual(
      expect.arrayContaining(["howl", "attack", "cackle", "vision", "shot"]),
    );
    expect(player.fadeOut.mock.calls[0]![0]).not.toContain("death");
    expect(player.fadeOut.mock.invocationCallOrder[0]).toBeLessThan(
      player.play.mock.invocationCallOrder.at(-1)!,
    );
  });

  it("tolls for the dead while the sunrise clears, once", () => {
    vi.useFakeTimers();
    const { close, cues, go } = run();
    go(at("attack"));
    close();
    go(at("morning"));
    act(() => void vi.advanceTimersByTime(5999));
    expect(cues()).toEqual(["night", "day"]);
    act(() => void vi.advanceTimersByTime(1));
    expect(cues()).toEqual(["night", "day", "lastDeath"]);
    close();
    expect(cues()).toEqual(["night", "day", "lastDeath"]);
    vi.useRealTimers();
  });

  it("tolls at once when the scene of the sunrise is tapped away", () => {
    const { close, cues, go } = run();
    go(at("attack"));
    close();
    go(at("morning"));
    close();
    expect(cues()).toEqual(["night", "day", "lastDeath"]);
  });

  it("does not toll for the hunter before the shot, but after it", () => {
    const { close, cues, go, player } = run();
    const hunted = (status: string, ...dead: string[]) =>
      ({
        ...at(status),
        dead,
        players: [{ name: "Jan", role: "hunter" }],
      }) as unknown as WerewolfState;
    go(at("attack"));
    close();
    go(hunted("morning", "Jan"));
    close();
    go(hunted("hunter", "Jan"));
    expect(cues()).toEqual(["night", "day"]);
    go(hunted("morning", "Jan"));
    expect(cues()).toEqual(["night", "day"]);
    go(hunted("hunter", "Jan"));
    go(hunted("day"));
    expect(cues()).toEqual(["night", "day", "death"]);
    expect(player.play.mock.lastCall).toEqual(["death", 1]);
  });

  it("tolls once for every dead person, with the crows only for the last one of the morning", () => {
    const { close, cues, go, player } = run();
    const dead = (status: string, ...names: string[]) =>
      ({ ...at(status), dead: names }) as unknown as WerewolfState;
    go(at("attack"));
    close();
    go(dead("morning", "Anna", "Ben", "Cem"));
    close();
    expect(cues().slice(2)).toEqual(["death", "death", "lastDeath"]);
    expect(player.play.mock.calls.slice(2).map(([, delay]) => delay as number)).toEqual([
      0, 2.5, 5,
    ]);
    go(at("vote"));
    player.play.mockClear();
    go(outAt("Dora", "Eli"));
    expect(cues()).toEqual(["verdict", "death", "death"]);
    go({ ...at("hunter"), dead: ["Jan"] } as unknown as WerewolfState);
    player.play.mockClear();
    go({ ...at("day"), shotDeaths: [{ name: "Ben" }] } as unknown as WerewolfState);
    expect(cues()).toEqual(["death", "death"]);
  });

  it("keeps the background of night and day, and ends it with the game", () => {
    vi.useFakeTimers();
    const { ambience, go, unmount } = run();
    expect(ambience()).toBeNull();
    go(at("attack"));
    // Not with the picture at once, but together with its fanfare.
    expect(ambience()).toBeNull();
    act(() => void vi.advanceTimersByTime(2500));
    expect(ambience()).toBe("night");
    go(at("morning"));
    // The night goes on until the fanfare of the day, without a silence in between.
    expect(ambience()).toBe("night");
    act(() => void vi.advanceTimersByTime(2500));
    expect(ambience()).toBe("day");
    unmount();
    expect(ambience()).toBeNull();
    vi.useRealTimers();
  });

  it.each([
    ["ambience", ["night", "howl", "shot", "death", "day", "lastDeath"], null],
    ["roles", ["night", "death", "day", "lastDeath"], "day"],
    ["signals", ["howl", "shot"], "day"],
  ] as const)("leaves out what is switched off: %s", (off, heard, background) => {
    const { ambience, close, cues, go } = run({ ...allWerewolfSounds, [off]: false });
    go(at("wolves"), { called: "wolf" });
    close();
    go(at("wolves"), { shot: true });
    go(at("morning"));
    close();
    expect(cues()).toEqual(heard);
    expect(ambience()).toBe(background);
  });

  it("closes the vote with the gavel and lets the bell follow", () => {
    const { close, cues, go, player } = run();
    go(at("vote"));
    close();
    go(outAt("Anna"));
    expect(cues().slice(-2)).toEqual(["verdict", "death"]);
    expect(player.play.mock.lastCall).toEqual(["death", 1.3]);
  });

  it("rests between two roles of the night, not before the first one and not on the way back", () => {
    const { close, cues, go, view } = run();
    go(at("cupid"), { called: "cupid" });
    close();
    expect(view()).toBeNull();
    go(at("attack"), { called: "wolf" });
    expect(view()?.time).toBe("rest");
    expect(cues()).toEqual(["night"]);
    close();
    expect(cues()).toEqual(["night", "howl"]);
    go(at("cupid"), { called: "cupid" });
    go(at("attack"), { called: "wolf" });
    expect(view()).toBeNull();
  });

  it("tolls right after the shot, once for each, and not again when the narrator goes on", () => {
    const { close, cues, go, player } = run();
    go(at("hunter"));
    close();
    player.play.mockClear();
    go(at("hunter"), { shot: true, shotDead: 2 });
    expect(player.play.mock.calls).toEqual([
      ["shot", undefined],
      ["death", 1],
      ["death", 3.5],
    ]);
    go(at("day"));
    close();
    expect(cues().filter((cue) => cue === "death")).toHaveLength(2);
  });

  it("fires the shot of the hunter again when it was taken back", () => {
    const { cues, go } = run();
    go(at("hunter"), { shot: true });
    go(at("hunter"), { shot: false });
    go(at("hunter"), { shot: true });
    expect(cues().filter((cue) => cue === "shot")).toHaveLength(2);
  });

  it("lets the night fall only when the narrator begins the game", () => {
    const { cues, go, hook } = run();
    go(at("wolves"), { waiting: true });
    expect(cues()).toEqual([]);
    expect(hook.result.current.veil).toBeNull();
    go(at("wolves"));
    expect(cues()).toEqual(["night"]);
    expect(hook.result.current.veil?.time).toBe("night");
  });

  it("stays silent between the steps of a night", () => {
    const { cues, go } = run();
    go(at("attack"));
    go(at("witch"));
    expect(cues()).toEqual(["night"]);
  });
});
