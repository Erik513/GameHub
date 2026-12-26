/** Every moment of a game that can be heard. The sound of a cue belongs to the player that implements the port. */
export type SoundCue =
  | "arrows"
  | "attack"
  | "buzz"
  | "cackle"
  | "correct"
  | "creak"
  | "hmm"
  | "day"
  | "death"
  | "door"
  | "explosion"
  | "flip"
  | "fuse"
  | "howl"
  | "lastDeath"
  | "love"
  | "hush"
  | "night"
  | "open"
  | "close"
  | "pass"
  | "ponder"
  | "shot"
  | "skip"
  | "swallow"
  | "swipe"
  | "tick"
  | "timeUp"
  | "turn"
  | "verdict"
  | "vision"
  | "vote"
  | "warning"
  | "win";

/** The quiet background of a scene, for as long as it lasts. */
export type Ambience = "day" | "night";

/** A sound that runs again and again while something is going on: the witch at her cauldron, the magician at work, the holder playing with the amulet. */
export type LoopSound = "bottles" | "brew" | "keys" | "magic";

/** Sound and vibration of the device. Implementations live outside the business layer. */
export interface FeedbackPlayer {
  /** Plays a cue now or after a delay. Without sound support, or at volume 0, nothing happens. */
  play(cue: SoundCue, delaySeconds?: number): void;
  /** Lets those of these cues that are still heard, or waiting to be, die away quickly. */
  fadeOut?(cues: readonly SoundCue[]): void;
  /** Starts the background of a scene, or ends it with `null`. It follows the volume. */
  ambience(scene: Ambience | null): void;
  /** Starts a sound that repeats without a break, or ends it with `null`. It follows the volume. */
  loop(sound: LoopSound | null): void;
  /** From 0 (silent) to 1. */
  setVolume(volume: number): void;
  /** Whether the device can vibrate at all. */
  readonly canVibrate: boolean;
  vibrate(pattern: readonly number[]): void;
}
