import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { WerewolfState } from "../../business/games/werewolf/stateMachine";
import { FeedbackProvider } from "../game-kit";
import { useNarratorCues } from "./useNarratorCues";

// Only the fields the cues look at.
const at = (status: string, night = 1) =>
  ({ status, night, announcement: [], log: [] }) as unknown as WerewolfState;

interface Props {
  readonly state: WerewolfState;
  readonly step?: { readonly wolves?: boolean; readonly shot?: boolean };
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
  return { cues, go, hook, player };
}

describe("useNarratorCues", () => {
  it("is heard when the night falls and the day comes, but not on the way back", () => {
    const { cues, go, hook, player } = run();
    go(at("attack"));
    expect(cues()).toEqual(["night"]);
    expect(hook.result.current?.time).toBe("night");
    go(at("day"));
    expect(cues()).toEqual(["night", "day"]);
    player.play.mockClear();
    go(at("attack"));
    expect(cues()).toEqual([]);
    expect(hook.result.current).toBeNull();
  });

  it("howls once a night when the werewolves are called, after the nightfall", () => {
    const { cues, go, player } = run();
    go(at("wolves"), { wolves: true });
    expect(cues()).toEqual(["night", "howl"]);
    const delay = player.play.mock.calls[1]![1] as number;
    expect(delay).toBeGreaterThan(2);
    go(at("witch"));
    go(at("wolves"), { wolves: true });
    expect(cues()).toEqual(["night", "howl"]);
    go(at("wolves", 2), { wolves: true });
    expect(cues().filter((cue) => cue === "howl")).toHaveLength(2);
  });

  it("fires the shot of the hunter once", () => {
    const { cues, go } = run();
    go(at("hunter"), { shot: true });
    go(at("hunter"), { shot: false });
    go(at("hunter"), { shot: true });
    expect(cues().filter((cue) => cue === "shot")).toHaveLength(1);
  });

  it("stays silent between the steps of a night", () => {
    const { cues, go } = run();
    go(at("attack"));
    go(at("witch"));
    expect(cues()).toEqual(["night"]);
  });
});
