import { useCallback, useRef, useState } from "react";

/**
 * Keeps the last notification of a component. Every `notify` call gets a new number, so showing
 * the same message twice in a row shows the notification twice (use the number as `key`).
 */
export function useNotice<T>() {
  const [notice, setNotice] = useState<{ readonly id: number; readonly value: T }>();
  const counter = useRef(0);
  const notify = useCallback((value: T) => {
    counter.current += 1;
    setNotice({ id: counter.current, value });
  }, []);
  /** Drops the notification, for a view that is closed and must not show it again. */
  const dismiss = useCallback(() => setNotice(undefined), []);
  return [notice, notify, dismiss] as const;
}
