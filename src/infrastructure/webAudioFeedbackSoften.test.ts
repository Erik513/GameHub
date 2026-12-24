import { expect, it, vi } from "vitest";
import { createWebAudioFeedback } from "./webAudioFeedback";

const soften = vi.fn();
vi.mock("./webAudioAmbience", () => ({
  createAmbiencePlayer: () => ({ unlock: vi.fn(), play: vi.fn(), soften }),
}));

it("turns the background down for the cauldron and the magic, not for the keys", () => {
  const player = createWebAudioFeedback({
    navigator: {},
    addEventListener: vi.fn(),
  } as unknown as Window & typeof globalThis);
  for (const [loop, quiet] of [
    ["brew", true],
    ["magic", true],
    ["keys", false],
    [null, false],
  ] as const) {
    player.loop(loop);
    expect(soften).toHaveBeenLastCalledWith(quiet);
  }
});
