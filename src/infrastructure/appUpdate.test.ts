import { afterEach, expect, it, vi } from "vitest";
import { createAppRefresh } from "./appUpdate";

afterEach(() => vi.useRealTimers());

function container(registration: Partial<ServiceWorkerRegistration> | undefined) {
  const target = new EventTarget();
  return Object.assign(target, {
    getRegistration: () => Promise.resolve(registration),
  }) as unknown as ServiceWorkerContainer;
}

it("reloads at once without a service worker", async () => {
  const reload = vi.fn();
  expect(await createAppRefresh({ serviceWorker: undefined, reload })()).toBe("reloading");
  expect(await createAppRefresh({ serviceWorker: container(undefined), reload })()).toBe(
    "reloading",
  );
  expect(reload).toHaveBeenCalledTimes(2);
});

it("does not reload when the check fails because there is no network", async () => {
  const reload = vi.fn();
  const serviceWorker = container({ update: () => Promise.reject(new TypeError("offline")) });
  expect(await createAppRefresh({ serviceWorker, reload })()).toBe("offline");
  expect(reload).not.toHaveBeenCalled();
});

it("reloads when there is no new version", async () => {
  const reload = vi.fn();
  const serviceWorker = container({
    update: () => Promise.resolve({} as ServiceWorkerRegistration),
    waiting: null,
    installing: null,
  });
  expect(await createAppRefresh({ serviceWorker, reload })()).toBe("reloading");
  expect(reload).toHaveBeenCalledTimes(1);
});

it("lets a waiting version take over before it reloads", async () => {
  const reload = vi.fn();
  const postMessage = vi.fn(() => {
    // The new version takes over after the message.
    queueMicrotask(() => serviceWorker.dispatchEvent(new Event("controllerchange")));
  });
  const waiting = { postMessage } as unknown as ServiceWorker;
  const serviceWorker: ServiceWorkerContainer = container({
    update: () => Promise.resolve({} as never),
    waiting,
  });
  expect(await createAppRefresh({ serviceWorker, reload })()).toBe("reloading");
  expect(postMessage).toHaveBeenCalledWith({ type: "skipWaiting" });
  expect(reload).toHaveBeenCalledTimes(1);
});

it("waits for a version that is still installing and reloads anyway if it never takes over", async () => {
  vi.useFakeTimers();
  const reload = vi.fn();
  const postMessage = vi.fn();
  const installing = Object.assign(new EventTarget(), {
    state: "installing",
    postMessage,
  }) as unknown as ServiceWorker & { state: string };
  const serviceWorker = container({ update: () => Promise.resolve({} as never), installing });
  const done = createAppRefresh({ serviceWorker, reload, timeoutMs: 500 })();
  await vi.advanceTimersByTimeAsync(0);
  expect(postMessage).not.toHaveBeenCalled();
  (installing as { state: string }).state = "installed";
  installing.dispatchEvent(new Event("statechange"));
  await vi.advanceTimersByTimeAsync(0);
  expect(postMessage).toHaveBeenCalledWith({ type: "skipWaiting" });
  expect(reload).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(500);
  expect(await done).toBe("reloading");
  expect(reload).toHaveBeenCalledTimes(1);
});

it("ignores a version that failed to install", async () => {
  const reload = vi.fn();
  const installing = Object.assign(new EventTarget(), { state: "redundant" }) as never;
  const serviceWorker = container({ update: () => Promise.resolve({} as never), installing });
  expect(await createAppRefresh({ serviceWorker, reload })()).toBe("reloading");
  expect(reload).toHaveBeenCalledTimes(1);
});
