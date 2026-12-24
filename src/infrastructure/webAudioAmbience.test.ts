import { afterEach, describe, expect, it, vi } from "vitest";
import { createAmbiencePlayer } from "./webAudioAmbience";

/** A browser with players of 100 seconds and timers that the test runs. */
function fakeBrowser() {
  const elements: FakeAudio[] = [];
  const gains: { gain: { value: number } }[] = [];
  let visibility: () => void = () => undefined;
  class FakeAudio {
    src = "";
    duration = 100;
    currentTime = 0;
    paused = true;
    onloadedmetadata: (() => void) | null = null;
    play = vi.fn(() => {
      this.paused = false;
      return Promise.resolve();
    });
    pause = () => (this.paused = true);
    constructor(src: string) {
      this.src = src;
      elements.push(this);
    }
  }
  const master = {};
  const context = {
    createGain: () => {
      const node = { gain: { value: 1 }, connect: vi.fn() };
      gains.push(node);
      return node;
    },
    createMediaElementSource: () => ({ connect: vi.fn() }),
  };
  const document = {
    visibilityState: "visible",
    addEventListener: (_: string, listener: () => void) => (visibility = listener),
  };
  const fetch = vi.fn((url: string) => Promise.resolve({ blob: () => url }));
  const target = {
    Audio: FakeAudio,
    URL: { createObjectURL: (url: string) => `blob:${url}` },
    fetch,
    document,
    setInterval: (run: () => void, ms: number) => window.setInterval(run, ms),
    clearInterval: (id: number) => window.clearInterval(id),
  } as unknown as Window & typeof globalThis;
  const stage = { context, master } as unknown as { context: AudioContext; master: GainNode };
  const player = createAmbiencePlayer(target, () => stage);
  /** Lets the recording load and tells the player its length. */
  const load = async () => {
    await vi.advanceTimersByTimeAsync(0);
    for (const element of elements) element.onloadedmetadata?.();
  };
  const loudness = () => gains.reduce((sum, node) => sum + node.gain.value, 0);
  const playing = () => elements.filter((element) => !element.paused);
  const show = (state: "hidden" | "visible") => {
    document.visibilityState = state;
    visibility();
  };
  return { elements, fetch, load, loudness, player, playing, show };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("background of a scene", () => {
  it("starts at a random place and fades in", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const { load, loudness, player, playing } = fakeBrowser();
    player.unlock();
    player.play("day");
    await load();
    const [first] = playing().filter((element) => element.src.includes("-day-"));
    expect(first?.currentTime).toBe(45);
    await vi.advanceTimersByTimeAsync(2000);
    // The pinned number picks the fourth recording of the day; its trim is 0.033.
    expect(loudness()).toBeGreaterThan(0.25 * 0.033);
    expect(loudness()).toBeLessThan(0.45 * 0.033);
  });

  it.each([
    // The trim of the recording that the pinned random numbers pick.
    ["day", 1.62],
    ["night", 0.71],
  ] as const)("gets louder and quieter but never silent (%s)", async (scene, trim) => {
    vi.useFakeTimers();
    const random = vi.spyOn(Math, "random").mockReturnValue(0);
    const { load, loudness, player } = fakeBrowser();
    player.play(scene);
    await load();
    await vi.advanceTimersByTimeAsync(9_000);
    expect(loudness()).toBeCloseTo(0.3 * trim);
    random.mockReturnValue(1 - 1e-9);
    await vi.advanceTimersByTimeAsync(8_000);
    expect(loudness()).toBeCloseTo(0.8 * trim);
  });

  it("fades into a new place before a recording ends", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { elements, load, player, playing } = fakeBrowser();
    player.play("day");
    await load();
    const running = elements.find((element) => !element.paused && element.src.includes("blob:"))!;
    running.currentTime = 96;
    await vi.advanceTimersByTimeAsync(100);
    await load();
    await vi.advanceTimersByTimeAsync(200);
    const next = playing().find((element) => element !== running && element.src.includes("blob:"));
    expect(next?.currentTime).toBe(0);
  });

  it("turns down softly under the sound of a role and comes back after it", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { load, loudness, player } = fakeBrowser();
    player.play("night");
    await load();
    await vi.advanceTimersByTimeAsync(5000);
    const full = loudness();
    player.soften(true);
    await vi.advanceTimersByTimeAsync(300);
    // On the way, not at once.
    expect(loudness()).toBeLessThan(full);
    expect(loudness()).toBeGreaterThan(full / 2);
    await vi.advanceTimersByTimeAsync(2000);
    expect(loudness()).toBeCloseTo(full / 4);
    player.soften(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect(loudness()).toBeCloseTo(full);
  });

  it("changes to another recording in a quiet moment", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { elements, load, loudness, player } = fakeBrowser();
    player.play("day");
    await load();
    const sources = () =>
      new Set(elements.filter((element) => element.src.includes("blob:")).map(({ src }) => src));
    await vi.advanceTimersByTimeAsync(59_000);
    expect(sources().size).toBe(1);
    await vi.advanceTimersByTimeAsync(2000);
    await load();
    await vi.advanceTimersByTimeAsync(2000);
    expect(sources().size).toBe(2);
    // Both are heard during the change, and it stays at the quietest level.
    expect(loudness()).toBeGreaterThan(0.2);
    expect(loudness()).toBeLessThan(0.49);
  });

  it("fades out when the scene is over and stops while the app is hidden", async () => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
    const { load, loudness, player, playing, show } = fakeBrowser();
    player.play("day");
    await load();
    await vi.advanceTimersByTimeAsync(6000);
    show("hidden");
    expect(loudness()).toBe(0);
    show("visible");
    await load();
    await vi.advanceTimersByTimeAsync(6000);
    expect(loudness()).toBeGreaterThan(0.2);
    player.play(null);
    await vi.advanceTimersByTimeAsync(1000);
    expect(loudness()).toBeGreaterThan(0.1);
    await vi.advanceTimersByTimeAsync(1500);
    expect(loudness()).toBe(0);
    expect(playing().filter((element) => element.src.includes("blob:"))).toHaveLength(0);
  });
});
