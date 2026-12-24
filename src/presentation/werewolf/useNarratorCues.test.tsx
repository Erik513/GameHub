import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { WerewolfState } from "../../business/games/werewolf/stateMachine";
import { FeedbackProvider } from "../game-kit";
import { useNarratorCues } from "./useNarratorCues";
import { allWerewolfSounds, WerewolfSoundsContext, type WerewolfSounds } from "./werewolfSounds";

// The announcement needs a whole game; here somebody has always died in the night.
vi.mock("../../business/games/werewolf/stateMachine", () => ({
  werewolfAnnouncement: () => [{ name: "Anna" }],
}));

// Only the fields the cues look at.
const at = (status: string, night = 1) =>
  ({ status, night, announcement: [], log: [] }) as unknown as WerewolfState;

interface Props {
  readonly state: WerewolfState;
  readonly step?: {
    readonly waiting?: boolean;
    readonly called?: "wolf" | "cupid" | "bodyguard" | "nightGuest" | "drunk" | "lovers" | "seer";
    readonly cover?: boolean;
    readonly decided?: readonly ("bodyguard" | "cupid" | "drunk" | "nightGuest" | "wolf")[];
    readonly loop?: "brew" | "keys" | "magic" | null;
    readonly shot?: boolean;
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
    expect(hook.result.current.veil?.time).toBe("night");
    go(at("day"));
    expect(cues()).toEqual(["night", "day"]);
    player.play.mockClear();
    go(at("attack"));
    expect(cues()).toEqual([]);
    expect(hook.result.current.veil).toBeNull();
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
    expect(cues()).toEqual(["night", "bow", "bottles"]);
  });

  it("shoots Cupid's arrows once the lovers are chosen and plays their harp when they wake", () => {
    const { close, cues, go } = run();
    go(at("cupid"), { called: "cupid" });
    close();
    expect(cues()).toEqual(["night", "bow"]);
    go(at("cupid"), { called: "cupid", decided: ["cupid"] });
    go(at("lovers"), { called: "lovers", decided: ["cupid"] });
    close();
    expect(cues()).toEqual(["night", "bow", "arrows", "love"]);
  });

  it("growls once the wolves have chosen and gulps once the drunk has seen his role", () => {
    const { close, cues, go } = run();
    go(at("attack"), { called: "wolf" });
    close();
    go(at("attack"), { called: "wolf", decided: ["wolf"] });
    go(at("drunkReveal"), { called: "drunk" });
    close();
    go(at("drunkReveal"), { called: "drunk", decided: ["drunk"] });
    expect(cues()).toEqual(["night", "howl", "attack", "bottles", "swallow"]);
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

  it("closes the door after a call for show too, when the narrator goes on", () => {
    const { close, cues, go } = run();
    go(at("bodyguard"), { called: "bodyguard", cover: true });
    close();
    expect(cues()).toEqual(["night"]);
    go(at("wolves"), { called: "wolf" });
    close();
    expect(cues()).toEqual(["night", "door", "howl"]);
  });

  it("tolls for the dead while the sunrise clears, once", () => {
    vi.useFakeTimers();
    const { close, cues, go } = run();
    go(at("attack"));
    close();
    go(at("morning"));
    act(() => void vi.advanceTimersByTime(4799));
    expect(cues()).toEqual(["night", "day"]);
    act(() => void vi.advanceTimersByTime(1));
    expect(cues()).toEqual(["night", "day", "death"]);
    close();
    expect(cues()).toEqual(["night", "day", "death"]);
    vi.useRealTimers();
  });

  it("tolls at once when the scene of the sunrise is tapped away", () => {
    const { close, cues, go } = run();
    go(at("attack"));
    close();
    go(at("morning"));
    close();
    expect(cues()).toEqual(["night", "day", "death"]);
  });

  it("keeps the background of night and day, and ends it with the game", () => {
    const { ambience, go, unmount } = run();
    expect(ambience()).toBeNull();
    go(at("attack"));
    expect(ambience()).toBe("night");
    go(at("morning"));
    expect(ambience()).toBe("day");
    unmount();
    expect(ambience()).toBeNull();
  });

  it.each([
    ["ambience", ["night", "howl", "shot", "day", "death"], null],
    ["roles", ["night", "day", "death"], "day"],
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
    go(at("exile"));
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
    expect(cues()).toEqual(["night", "bow"]);
    close();
    expect(cues()).toEqual(["night", "bow", "howl"]);
    go(at("cupid"), { called: "cupid" });
    go(at("attack"), { called: "wolf" });
    expect(view()).toBeNull();
  });

  it("fires the shot of the hunter once", () => {
    const { cues, go } = run();
    go(at("hunter"), { shot: true });
    go(at("hunter"), { shot: false });
    go(at("hunter"), { shot: true });
    expect(cues().filter((cue) => cue === "shot")).toHaveLength(1);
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
