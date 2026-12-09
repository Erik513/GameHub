export type AppRefreshResult = "reloading" | "offline";

interface AppRefreshEnvironment {
  /** The service worker container of the browser; missing where there is no offline support. */
  readonly serviceWorker: ServiceWorkerContainer | undefined;
  readonly reload: () => void;
  /** How long to wait for the new version to take over before the page is reloaded anyway. */
  readonly timeoutMs?: number;
}

function installed(worker: ServiceWorker): Promise<ServiceWorker | null> {
  return new Promise((resolve) => {
    const check = () => {
      if (worker.state !== "installed" && worker.state !== "redundant") return;
      worker.removeEventListener("statechange", check);
      resolve(worker.state === "installed" ? worker : null);
    };
    worker.addEventListener("statechange", check);
    check();
  });
}

function takeOver(
  container: ServiceWorkerContainer,
  worker: ServiceWorker,
  timeoutMs: number,
): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      container.removeEventListener("controllerchange", done);
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);
    container.addEventListener("controllerchange", done);
    worker.postMessage({ type: "skipWaiting" });
  });
}

/**
 * Looks for a new version of the app and shows it: an installed app is served from its cache, and a new
 * version waits there until the app is closed. Pulling down starts it right away, then the page reloads.
 * Without a network the check fails and nothing is reloaded.
 */
export function createAppRefresh(
  environment: AppRefreshEnvironment,
): () => Promise<AppRefreshResult> {
  const { serviceWorker: container, reload, timeoutMs = 3000 } = environment;
  return async () => {
    const registration = await container?.getRegistration();
    if (!container || !registration) {
      reload();
      return "reloading";
    }
    try {
      await registration.update();
    } catch {
      return "offline";
    }
    const next =
      registration.waiting ??
      (registration.installing ? await installed(registration.installing) : null);
    if (next) await takeOver(container, next, timeoutMs);
    reload();
    return "reloading";
  };
}
