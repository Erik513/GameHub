/**
 * What every controller of a match shares: the UI reads a snapshot, listens for changes and the
 * match is closed once. The controller keeps its own state and says how the snapshot is built.
 */
export function createMatchStore<View>(build: () => View) {
  const listeners = new Set<() => void>();
  let view = build();
  let disposed = false;

  return {
    getSnapshot: (): View => view,
    subscribe: (listener: () => void): (() => void) => {
      if (!disposed) listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Builds the snapshot again and tells everyone who listens. */
    publish: (): void => {
      view = build();
      for (const listener of listeners) listener();
    },
    isDisposed: (): boolean => disposed,
    /** Closes the match once; `release` may still publish a last time. */
    dispose: (release: () => void): void => {
      if (disposed) return;
      disposed = true;
      release();
      listeners.clear();
    },
  };
}
