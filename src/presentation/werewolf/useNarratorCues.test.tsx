import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import type { WerewolfState } from "../../business/games/werewolf/stateMachine";
import { FeedbackProvider } from "../game-kit";
import { useNarratorCues } from "./useNarratorCues";

// Only the fields the cues look at.
const at = (status: string, night = 1) =>
  ({ status, night, announcement: [], log: [] }) as unknown as WerewolfState;

function run() {
  const player = {
    canVibrate: false,
    play: vi.fn(),
    setVolume: vi.fn(),
    vibrate: vi.fn(),
  };
  const hook = renderHook((state: WerewolfState) => useNarratorCues(state), {
    initialProps: at("roles"),
    wrapper: ({ children }: { children: ReactNode }) => (
      <FeedbackProvider player={player}>{children}</FeedbackProvider>
    ),
  });
  const go = (state: WerewolfState) => act(() => hook.rerender(state));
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

  it("stays silent between the steps of a night", () => {
    const { cues, go } = run();
    go(at("attack"));
    go(at("witch"));
    expect(cues()).toEqual(["night"]);
  });

  it("rolls the drums when the vote is over", () => {
    const { cues, go } = run();
    go(at("vote"));
    go(at("day"));
    expect(cues()).toContain("drums");
  });
});
