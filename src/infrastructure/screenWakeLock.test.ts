import { describe, expect, it, vi } from "vitest";
import { createScreenWakeLock } from "./screenWakeLock";

function fakeWindow(request?: () => Promise<unknown>) {
  const document = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const navigator = request ? { wakeLock: { request } } : {};
  return { document, navigator } as unknown as Window;
}

const sentinel = () => {
  const lock = {
    released: false,
    release: vi.fn(() => {
      lock.released = true;
      return Promise.resolve();
    }),
  };
  return lock;
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("screen wake lock", () => {
  it("keeps the screen on until it is given back", async () => {
    const lock = sentinel();
    const request = vi.fn(() => Promise.resolve(lock));
    const stop = createScreenWakeLock(fakeWindow(request)).keepAwake();
    await settle();
    expect(request).toHaveBeenCalledWith("screen");
    stop();
    expect(lock.release).toHaveBeenCalledOnce();
  });

  it("asks again when the page is back after the browser dropped the lock", async () => {
    const lock = sentinel();
    const request = vi.fn(() => Promise.resolve(lock));
    const target = fakeWindow(request);
    createScreenWakeLock(target).keepAwake();
    await settle();
    lock.released = true;
    target.document.dispatchEvent(new Event("visibilitychange"));
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("gives back a lock that arrives after the game is over", async () => {
    const lock = sentinel();
    const stop = createScreenWakeLock(fakeWindow(() => Promise.resolve(lock))).keepAwake();
    stop();
    await settle();
    expect(lock.release).toHaveBeenCalledOnce();
  });

  it("does nothing without support or when the browser refuses", async () => {
    expect(() => createScreenWakeLock(fakeWindow()).keepAwake()()).not.toThrow();
    const stop = createScreenWakeLock(
      fakeWindow(() => Promise.reject(new Error("low battery"))),
    ).keepAwake();
    await settle();
    expect(() => stop()).not.toThrow();
  });
});
