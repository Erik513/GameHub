import { createContext, useContext, useEffect } from "react";
import type { SoundCue } from "../../business/shared/feedback";

export const soundLevels = ["off", "low", "normal", "loud"] as const;
export type SoundLevel = (typeof soundLevels)[number];

export interface Feedback {
  /** Whether the app can make sound at all (without it the switches are not shown). */
  readonly available: boolean;
  readonly canVibrate: boolean;
  readonly level: SoundLevel;
  readonly vibration: boolean;
  readonly play: (cue: SoundCue, delaySeconds?: number) => void;
  readonly vibrate: (pattern: readonly number[]) => void;
  readonly setLevel: (level: SoundLevel) => void;
  /** Switches the sound off, or back on at the level it had. */
  readonly toggleMute: () => void;
  readonly setVibration: (on: boolean) => void;
}

const nothing = () => undefined;

export const FeedbackContext = createContext<Feedback>({
  available: false,
  canVibrate: false,
  level: "off",
  vibration: false,
  play: nothing,
  vibrate: nothing,
  setLevel: nothing,
  toggleMute: nothing,
  setVibration: nothing,
});

/** Sound and vibration of the app; silent without a provider. */
export function useFeedback(): Feedback {
  return useContext(FeedbackContext);
}

/** Plays a cue once when the screen appears. */
export function useCueOnShow(cue: SoundCue | null, delaySeconds = 0): void {
  const { play } = useFeedback();
  useEffect(() => {
    if (cue === null) return;
    // As a task of its own: the double mount of the strict mode cancels the first one.
    const timer = window.setTimeout(() => play(cue, delaySeconds), 0);
    return () => window.clearTimeout(timer);
  }, [cue, delaySeconds, play]);
}
