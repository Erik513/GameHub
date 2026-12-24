/** Every moment of a game that can be heard. The sound of a cue belongs to the player that implements the port. */
export type SoundCue =
  | "buzz"
  | "correct"
  | "day"
  | "death"
  | "explosion"
  | "flip"
  | "fuse"
  | "howl"
  | "night"
  | "open"
  | "pass"
  | "shot"
  | "skip"
  | "swipe"
  | "tick"
  | "timeUp"
  | "turn"
  | "vote"
  | "warning"
  | "win";

/** The quiet background of a scene, for as long as it lasts. */
export type Ambience = "day" | "night";

/** Sound and vibration of the device. Implementations live outside the business layer. */
export interface FeedbackPlayer {
  /** Plays a cue now or after a delay. Without sound support, or at volume 0, nothing happens. */
  play(cue: SoundCue, delaySeconds?: number): void;
  /** Starts the background of a scene, or ends it with `null`. It follows the volume. */
  ambience(scene: Ambience | null): void;
  /** From 0 (silent) to 1. */
  setVolume(volume: number): void;
  /** Whether the device can vibrate at all. */
  readonly canVibrate: boolean;
  vibrate(pattern: readonly number[]): void;
}
