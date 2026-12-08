/** Clock, randomness and lifecycle of a local game. Schedule callbacks as one-shot asynchronous tasks. */
export interface WordBombRuntime {
  readonly now: () => number;
  readonly random: () => number;
  readonly schedule: (callback: () => void, delayMs: number) => () => void;
  readonly onWake: (callback: () => void) => () => void;
}

export const browserWordBombRuntime: WordBombRuntime = {
  now: () => Date.now(),
  random: () => Math.random(),
  schedule(callback, delayMs) {
    const timer = window.setTimeout(callback, delayMs);
    return () => window.clearTimeout(timer);
  },
  onWake(callback) {
    const onVisible = () => {
      if (document.visibilityState === "visible") callback();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", callback);
    window.addEventListener("focus", callback);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", callback);
      window.removeEventListener("focus", callback);
    };
  },
};
