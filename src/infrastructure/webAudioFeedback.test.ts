import { describe, expect, it, vi } from "vitest";
import type { SoundCue } from "../business/shared/feedback";
import { createWebAudioFeedback } from "./webAudioFeedback";

const cues: readonly SoundCue[] = [
  "buzz",
  "correct",
  "day",
  "explosion",
  "flip",
  "fuse",
  "night",
  "open",
  "close",
  "pass",
  "skip",
  "swipe",
  "tick",
  "timeUp",
  "turn",
  "vote",
  "warning",
  "win",
];

function fakeBrowser() {
  const started: number[] = [];
  const contexts: FakeContext[] = [];
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  });
  const node = () => ({
    gain: param(),
    frequency: param(),
    type: "",
    buffer: null,
    loop: false,
    connect: <T>(next: T) => next,
    playbackRate: param(),
    start: (at: number) => started.push(at),
    stop: vi.fn(),
  });
  class FakeContext {
    state = "suspended";
    currentTime = 10;
    sampleRate = 100;
    destination = node();
    resume = vi.fn(() => Promise.resolve());
    createGain = node;
    createOscillator = node;
    createBufferSource = node;
    createBiquadFilter = node;
    createDynamicsCompressor = node;
    createConvolver = node;
    decodeAudioData = () => Promise.resolve({});
    createBuffer = (_: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    });
    constructor() {
      contexts.push(this);
    }
  }
  const listeners = new Map<string, () => void>();
  const vibrate = vi.fn();
  const fetch = vi.fn(() => Promise.resolve({ arrayBuffer: () => new ArrayBuffer(0) }));
  const target = {
    AudioContext: FakeContext,
    fetch,
    setTimeout: (run: () => void, after: number) => window.setTimeout(run, after),
    clearTimeout: (timer: number) => window.clearTimeout(timer),
    navigator: { vibrate },
    addEventListener: (type: string, listener: () => void) => listeners.set(type, listener),
  } as unknown as Window & typeof globalThis;
  return { contexts, fetch, listeners, started, target, vibrate };
}

describe("createWebAudioFeedback", () => {
  it("makes every cue audible with one shared context", () => {
    const { contexts, started, target } = fakeBrowser();
    const player = createWebAudioFeedback(target);
    for (const cue of cues) {
      const before = started.length;
      player.play(cue);
      expect(started.length, cue).toBeGreaterThan(before);
    }
    expect(contexts).toHaveLength(1);
    expect(contexts[0]?.resume).toHaveBeenCalled();
  });

  it("plays the recordings after loading each file once", async () => {
    const { fetch, started, target } = fakeBrowser();
    const player = createWebAudioFeedback(target);
    player.play("howl", 3);
    player.play("shot");
    await vi.waitFor(() => expect(started).toEqual([13, 10]));
    player.play("howl");
    await vi.waitFor(() => expect(started).toHaveLength(3));
    // Every recording of the app, once.
    expect(fetch).toHaveBeenCalledTimes(25);
  });

  it("tolls for a death, and the parts of the arrows one after the other", async () => {
    const { started, target } = fakeBrowser();
    const player = createWebAudioFeedback(target);
    player.play("death");
    await vi.waitFor(() => expect(started).toEqual([10]));
    started.length = 0;
    player.play("arrows");
    // Laid on, drawn, two arrows almost at once, then the harp.
    await vi.waitFor(() => expect(started).toHaveLength(5));
    expect(started).toEqual([
      10,
      10.65,
      ...[11.2, 11.31, 11.65].map((time) => expect.closeTo(time) as number),
    ]);
  });

  it("stays silent when a recording cannot be loaded", async () => {
    const { fetch, started, target } = fakeBrowser();
    fetch.mockRejectedValue(new Error("offline"));
    createWebAudioFeedback(target).play("howl");
    await new Promise((resolve) => setTimeout(resolve));
    expect(started).toEqual([]);
  });

  it.each([
    ["brew", 12],
    ["magic", 10.5],
  ] as const)("lets the role wake before its background begins: %s", async (loop, begin) => {
    const { started, target } = fakeBrowser();
    createWebAudioFeedback(target).loop(loop);
    await vi.waitFor(() => expect(started).toEqual([begin]));
  });

  it("ends a recording early, also one that is not loaded yet", async () => {
    const { started, target } = fakeBrowser();
    const player = createWebAudioFeedback(target);
    player.play("cackle");
    player.fadeOut?.(["cackle"]);
    player.play("howl");
    player.fadeOut?.(["cackle"]);
    await vi.waitFor(() => expect(started).toHaveLength(1));
  });

  it("plays the keys piece by piece until they are ended", async () => {
    const { started, target } = fakeBrowser();
    const player = createWebAudioFeedback(target);
    vi.useFakeTimers();
    player.loop("keys");
    await vi.advanceTimersByTimeAsync(0);
    expect(started).toHaveLength(1);
    // Never longer than the longest piece with the longest pause.
    await vi.advanceTimersByTimeAsync(8500);
    expect(started.length).toBeGreaterThan(1);
    player.loop(null);
    const heard = started.length;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(started).toHaveLength(heard);
    vi.useRealTimers();
  });

  it("starts a delayed cue later", () => {
    const { started, target } = fakeBrowser();
    createWebAudioFeedback(target).play("flip", 2);
    // The two parts of the sound follow each other, both after the delay.
    expect(started).toEqual([12, 12.06]);
  });

  it("stays silent at volume 0 and makes no audio context", () => {
    const { contexts, listeners, target } = fakeBrowser();
    const player = createWebAudioFeedback(target);
    player.setVolume(0);
    player.play("win");
    listeners.get("pointerdown")?.();
    expect(contexts).toHaveLength(0);
  });

  it("unlocks the audio with the first touch", () => {
    const { contexts, listeners, target } = fakeBrowser();
    createWebAudioFeedback(target);
    listeners.get("pointerdown")?.();
    expect(contexts).toHaveLength(1);
  });

  it("vibrates where the device can", () => {
    const { target, vibrate } = fakeBrowser();
    const player = createWebAudioFeedback(target);
    player.vibrate([100]);
    expect(player.canVibrate).toBe(true);
    expect(vibrate).toHaveBeenCalledWith([100]);
  });

  it("does nothing without audio and vibration support", () => {
    const target = {
      navigator: {},
      addEventListener: vi.fn(),
    } as unknown as Window & typeof globalThis;
    const player = createWebAudioFeedback(target);
    expect(() => {
      player.play("win");
      player.vibrate([1]);
    }).not.toThrow();
    expect(player.canVibrate).toBe(false);
  });
});
