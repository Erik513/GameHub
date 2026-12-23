/** Keeps the screen of the device on, so a phone does not lock while a game is running. */
export interface ScreenWakeLock {
  /** Keeps the screen on until the returned function is called. */
  readonly keepAwake: () => () => void;
}
