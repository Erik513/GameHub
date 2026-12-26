import { createContext, useContext, useEffect } from "react";
import type { Ambience, LoopSound, SoundCue } from "../../business/shared/feedback";

/** The volume is set in steps from 0 (silent) to this. */
export const maxVolume = 10;

export interface Feedback {
  /** Whether the app can make sound at all (without it the switches are not shown). */
  readonly available: boolean;
  readonly canVibrate: boolean;
  /** From 0 (silent) to `maxVolume`. */
  readonly volume: number;
  /** Whether nothing is heard now: the volume is zero or the open game is muted. */
  readonly muted: boolean;
  /** Tells which game is open, so its own mute applies; `null` outside of a game. */
  readonly openGame: (gameId: string | null) => void;
  readonly vibration: boolean;
  readonly play: (cue: SoundCue, delaySeconds?: number) => void;
  readonly vibrate: (pattern: readonly number[]) => void;
  readonly setAmbience: (scene: Ambience | null) => void;
  readonly setLoop: (sound: LoopSound | null) => void;
  readonly fadeOut: (cues: readonly SoundCue[]) => void;
  readonly setVolume: (volume: number) => void;
  /** The slider was let go: this is the volume to come back to after muting. */
  readonly keepVolume: () => void;
  /** Mutes the open game and brings it back; outside of a game the whole app. */
  readonly toggleMute: () => void;
  readonly setVibration: (on: boolean) => void;
}

const nothing = () => undefined;

export const FeedbackContext = createContext<Feedback>({
  available: false,
  canVibrate: false,
  volume: 0,
  muted: true,
  openGame: nothing,
  vibration: false,
  play: nothing,
  vibrate: nothing,
  setAmbience: nothing,
  setLoop: nothing,
  fadeOut: nothing,
  setVolume: nothing,
  keepVolume: nothing,
  toggleMute: nothing,
  setVibration: nothing,
});

/** Sound and vibration of the app; silent without a provider. */
export function useFeedback(): Feedback {
  return useContext(FeedbackContext);
}

/** Marks the game as the open one for as long as the screen shows it. */
export function useOpenGame(gameId: string | null): void {
  const { openGame } = useFeedback();
  useEffect(() => {
    openGame(gameId);
    return () => openGame(null);
  }, [gameId, openGame]);
}

/** Plays a cue once when the screen appears. */
export function useCueOnShow(cue: SoundCue | null): void {
  const { play } = useFeedback();
  useEffect(() => {
    if (cue === null) return;
    // As a task of its own: the double mount of the strict mode cancels the first one.
    const timer = window.setTimeout(() => play(cue), 0);
    return () => window.clearTimeout(timer);
  }, [cue, play]);
}
