import { flushSync } from "react-dom";

let fading = false;

/** True while a game is left: cards then neither slide out nor in, the whole screen fades. */
export function fadingToMenu(): boolean {
  return fading;
}

/**
 * Leaves a game: the screen fades out and the menu fades in. Where the browser cannot do that, or with reduced motion,
 * the menu is simply there.
 */
export function fadeToMenu(leave: () => void): void {
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (still || typeof document.startViewTransition !== "function") {
    leave();
    return;
  }
  document.startViewTransition(() => {
    fading = true;
    flushSync(leave);
    fading = false;
  });
}
