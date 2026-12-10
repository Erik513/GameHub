/** Tells when something could not be saved (the storage of the device is full or blocked). */
export interface StorageProblems {
  /** Calls `listener` for every failed save, and once for one that failed before; returns the way to stop. */
  subscribe(listener: () => void): () => void;
}
