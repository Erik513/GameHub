import type { StorageProblems } from "../business/shared/storageProblems";

/**
 * Collects the failed saves of the storage adapters. A failure that happens before anyone listens (the
 * app saves while it starts) is kept for the first listener.
 */
export function createStorageProblems(): StorageProblems & { readonly report: () => void } {
  const listeners = new Set<() => void>();
  let missed = false;
  return {
    report: () => {
      if (listeners.size === 0) missed = true;
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      if (missed) {
        missed = false;
        listener();
      }
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
