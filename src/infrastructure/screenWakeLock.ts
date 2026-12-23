import type { ScreenWakeLock } from "../business/shared/screenWakeLock";

/**
 * The Screen Wake Lock of the browser. A browser without it (or one that refuses, for example to save battery) simply
 * lets the screen turn off as before. The browser drops the lock when the page is hidden, so it is asked for again when
 * the page is back.
 */
export function createScreenWakeLock(target: Window): ScreenWakeLock {
  return {
    keepAwake() {
      const wakeLock = (target.navigator as { readonly wakeLock?: WakeLock }).wakeLock;
      if (!wakeLock) return () => undefined;
      let sentinel: WakeLockSentinel | undefined;
      let pending = false;
      let done = false;

      function request() {
        if (done || pending || target.document.visibilityState !== "visible") return;
        if (sentinel && !sentinel.released) return;
        pending = true;
        wakeLock!
          .request("screen")
          .then((next) => {
            if (done) void next.release();
            else sentinel = next;
          })
          .catch(() => undefined)
          .finally(() => {
            pending = false;
          });
      }

      target.document.addEventListener("visibilitychange", request);
      request();
      return () => {
        done = true;
        target.document.removeEventListener("visibilitychange", request);
        if (sentinel && !sentinel.released) void sentinel.release();
      };
    },
  };
}
