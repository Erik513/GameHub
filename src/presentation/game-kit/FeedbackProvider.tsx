import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import type { FeedbackPlayer } from "../../business/shared/feedback";
import { FeedbackContext, maxVolume, type Feedback } from "./FeedbackContext";
import { usePersistentState } from "./usePersistentState";

interface Saved {
  readonly volume: number;
  /** The volume before the sound was switched off. */
  readonly lastVolume: number;
  readonly vibration: boolean;
}

const start: Saved = { volume: 7, lastVolume: 7, vibration: true };

const isStep = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= maxVolume;

/** The ear hears loudness unevenly, so the lower steps are closer together. */
const gainOf = (volume: number) => (volume / maxVolume) ** 1.5;

function parseSaved(raw: unknown): Saved | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { volume, lastVolume, vibration } = raw as Record<string, unknown>;
  return isStep(volume) && isStep(lastVolume) && lastVolume > 0 && typeof vibration === "boolean"
    ? { volume, lastVolume, vibration }
    : undefined;
}

/** Gives every screen the sound of the app and remembers how loud it is. */
export function FeedbackProvider({
  player,
  children,
}: {
  readonly player?: FeedbackPlayer | undefined;
  readonly children: ReactNode;
}) {
  const [saved, setSaved] = usePersistentState("app.sound", () => start, parseSaved);
  const { volume, vibration } = saved;

  useEffect(() => player?.setVolume(gainOf(volume)), [volume, player]);

  const play = useCallback<Feedback["play"]>(
    (cue, delaySeconds) => player?.play(cue, delaySeconds),
    [player],
  );
  const vibrate = useCallback<Feedback["vibrate"]>(
    (pattern) => {
      if (vibration) player?.vibrate(pattern);
    },
    [player, vibration],
  );

  const value = useMemo<Feedback>(() => {
    const setVolume = (next: number) => {
      // At once, so a sound in the same tap already has the new volume.
      player?.setVolume(gainOf(next));
      setSaved((now) => ({ ...now, volume: next }));
    };
    const keepVolume = () =>
      setSaved((now) => (now.volume > 0 ? { ...now, lastVolume: now.volume } : now));
    return {
      available: player !== undefined,
      canVibrate: player?.canVibrate ?? false,
      volume,
      vibration,
      play,
      vibrate,
      setVolume,
      keepVolume,
      toggleMute: () => setVolume(volume === 0 ? saved.lastVolume : 0),
      setVibration: (on) => setSaved((now) => ({ ...now, vibration: on })),
    };
  }, [volume, play, player, saved.lastVolume, setSaved, vibrate, vibration]);

  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>;
}
