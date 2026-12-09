import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { AppRefreshResult } from "../infrastructure/appUpdate";
import { Icon } from "./components";

const THRESHOLD = 70;
const MAX_PULL = 110;
const OFFLINE_MS = 2500;

type Status = "idle" | "pulling" | "ready" | "loading" | "offline";

/** True when the touch started in something that is scrolled down, so pulling should scroll it back instead. */
function scrolledAway(target: EventTarget | null) {
  let element = target instanceof Element ? target : null;
  while (element) {
    if (element.scrollTop > 0) return true;
    element = element.parentElement;
  }
  return false;
}

/**
 * Pull down at the top of a page (touch only) and let go to look for a new version of the app and reload it.
 * An installed app has no reload button. It does nothing while `enabled` is off, which is the case in a
 * running game: a reload would end it.
 */
export function PullToRefresh({
  enabled,
  onRefresh,
}: {
  readonly enabled: boolean;
  readonly onRefresh: () => Promise<AppRefreshResult>;
}) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<Status>("idle");
  const [pull, setPull] = useState(0);
  const latest = useRef({ enabled, onRefresh });
  const busy = useRef(false);

  useEffect(() => {
    latest.current = { enabled, onRefresh };
  });

  useEffect(() => {
    let startY: number | null = null;
    let origin: EventTarget | null = null;
    let distance = 0;
    let timer: number | undefined;

    const reset = () => {
      startY = null;
      origin = null;
      distance = 0;
      setPull(0);
      setStatus("idle");
    };
    const onStart = (event: TouchEvent) => {
      const target = event.target;
      if (
        busy.current ||
        !latest.current.enabled ||
        event.touches.length !== 1 ||
        scrolledAway(target) ||
        (target instanceof Element && target.closest("dialog[open], [role='dialog']"))
      )
        return;
      startY = event.touches[0]!.clientY;
      origin = target;
    };
    const onMove = (event: TouchEvent) => {
      if (startY === null) return;
      const delta = event.touches[0]!.clientY - startY;
      if (delta <= 0 || scrolledAway(origin) || !latest.current.enabled) {
        reset();
        return;
      }
      distance = Math.min(MAX_PULL, delta * 0.5);
      setPull(distance);
      setStatus(distance >= THRESHOLD ? "ready" : "pulling");
    };
    const onEnd = () => {
      if (startY === null) return;
      if (distance < THRESHOLD) {
        reset();
        return;
      }
      startY = null;
      busy.current = true;
      setStatus("loading");
      setPull(THRESHOLD);
      void latest.current
        .onRefresh()
        .then((result) => {
          if (result !== "offline") return;
          setStatus("offline");
          timer = window.setTimeout(() => {
            busy.current = false;
            reset();
          }, OFFLINE_MS);
        })
        .catch(() => {
          busy.current = false;
          reset();
        });
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", reset, { passive: true });
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", onMove);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", reset);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`pull-refresh${status === "idle" ? "" : " pull-refresh--visible"}${
        status === "ready" ? " pull-refresh--ready" : ""
      }${status === "loading" ? " pull-refresh--loading" : ""}`}
      style={{ "--pull": `${pull}px` } as React.CSSProperties}
    >
      <Icon name="reset" />
      <span>
        {t(
          status === "ready"
            ? "pullRefresh.release"
            : status === "loading"
              ? "pullRefresh.loading"
              : status === "offline"
                ? "pullRefresh.offline"
                : "pullRefresh.pull",
        )}
      </span>
    </div>
  );
}
