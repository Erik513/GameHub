import { useCallback, useEffect, useMemo, type ReactNode } from "react";
import type { FeedbackPlayer } from "../../business/shared/feedback";
import { FeedbackContext, soundLevels, type Feedback, type SoundLevel } from "./FeedbackContext";
import { usePersistentState } from "./usePersistentState";

const volumes: Record<SoundLevel, number> = { off: 0, low: 0.3, normal: 0.65, loud: 1 };

interface Saved {
  readonly level: SoundLevel;
  /** The level before the sound was switched off. */
  readonly lastLevel: SoundLevel;
  readonly vibration: boolean;
}

const start: Saved = { level: "normal", lastLevel: "normal", vibration: true };

const isLevel = (value: unknown): value is SoundLevel => soundLevels.some((l) => l === value);

function parseSaved(raw: unknown): Saved | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { level, lastLevel, vibration } = raw as Record<string, unknown>;
  return isLevel(level) &&
    isLevel(lastLevel) &&
    lastLevel !== "off" &&
    typeof vibration === "boolean"
    ? { level, lastLevel, vibration }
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
  const { level, vibration } = saved;

  useEffect(() => player?.setVolume(volumes[level]), [level, player]);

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
    const setLevel = (next: SoundLevel) => {
      // At once, so a sound in the same tap already has the new volume.
      player?.setVolume(volumes[next]);
      setSaved((now) => ({
        ...now,
        level: next,
        lastLevel: next === "off" ? now.lastLevel : next,
      }));
    };
    return {
      available: player !== undefined,
      canVibrate: player?.canVibrate ?? false,
      level,
      vibration,
      play,
      vibrate,
      setLevel,
      toggleMute: () => setLevel(level === "off" ? saved.lastLevel : "off"),
      setVibration: (on) => setSaved((now) => ({ ...now, vibration: on })),
    };
  }, [level, play, player, saved.lastLevel, setSaved, vibrate, vibration]);

  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>;
}
