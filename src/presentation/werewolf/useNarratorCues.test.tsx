import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { WerewolfState } from "../../business/games/werewolf/stateMachine";
import { FeedbackProvider } from "../game-kit";
import { useNarratorCues } from "./useNarratorCues";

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
    readonly wolves?: boolean;
    readonly shot?: boolean;
  };
}

function run() {
  const player = {
    canVibrate: false,
    play: vi.fn(),
    setVolume: vi.fn(),
    vibrate: vi.fn(),
  };
  const hook = renderHook(({ state, step }: Props) => useNarratorCues(state, step), {
    initialProps: { state: at("roles"), step: {} },
    wrapper: ({ children }: { children: ReactNode }) => (
      <FeedbackProvider player={player}>{children}</FeedbackProvider>
    ),
  });
  const go = (state: WerewolfState, step?: Props["step"]) =>
    act(() => hook.rerender({ state, step: step ?? {} }));
  const cues = () => player.play.mock.calls.map(([cue]) => cue as string);
  const close = () => act(() => hook.result.current.closeVeil());
  return { close, cues, go, hook, player };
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
    go(at("wolves"), { wolves: true });
    expect(cues()).toEqual(["night"]);
    close();
    expect(cues()).toEqual(["night", "howl"]);
    go(at("witch"));
    go(at("wolves"), { wolves: true });
    expect(cues()).toEqual(["night", "howl"]);
    go(at("wolves", 2), { wolves: true });
    close();
    expect(cues().filter((cue) => cue === "howl")).toHaveLength(2);
  });

  it("tolls for the dead of the night after the scene of the sunrise", () => {
    const { close, cues, go, player } = run();
    go(at("attack"));
    close();
    go(at("morning"));
    expect(cues()).toEqual(["night", "day"]);
    close();
    expect(cues()).toEqual(["night", "day", "death"]);
    expect(player.play.mock.calls[2]![1]).toBe(1.5);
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
