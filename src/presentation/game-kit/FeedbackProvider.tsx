import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { FeedbackPlayer } from "../../business/shared/feedback";
import { FeedbackContext, maxVolume, type Feedback } from "./FeedbackContext";
import { usePersistentState } from "./usePersistentState";

interface Saved {
  readonly volume: number;
  /** The volume before the sound was switched off. */
  readonly lastVolume: number;
  readonly vibration: boolean;
  /** Switched off with the speaker outside of a game; the volume stays where it is. */
  readonly off: boolean;
  /** The games that were muted with the speaker in their bar. */
  readonly mutedGames: readonly string[];
}

const start: Saved = { volume: 7, lastVolume: 7, vibration: true, off: false, mutedGames: [] };

const isStep = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= maxVolume;

/** The ear hears loudness unevenly, so the lower steps are closer together. */
const gainOf = (volume: number) => (volume / maxVolume) ** 1.5;

function parseSaved(raw: unknown): Saved | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const { volume, lastVolume, vibration, off, mutedGames } = raw as Record<string, unknown>;
  return isStep(volume) && isStep(lastVolume) && lastVolume > 0 && typeof vibration === "boolean"
    ? {
        volume,
        lastVolume,
        vibration,
        off: off === true,
        // Saved before games could be muted one by one: none is.
        mutedGames: Array.isArray(mutedGames)
          ? mutedGames.filter((id): id is string => typeof id === "string")
          : [],
      }
    : undefined;
}

/** Gives every screen the sound of the app and remembers how loud it is and which games are muted. */
export function FeedbackProvider({
  player,
  children,
}: {
  readonly player?: FeedbackPlayer | undefined;
  readonly children: ReactNode;
}) {
  const [saved, setSaved] = usePersistentState("app.sound", () => start, parseSaved);
  const { volume, vibration, off, mutedGames } = saved;
  const [gameId, openGame] = useState<string | null>(null);
  const gameMuted = gameId !== null && mutedGames.includes(gameId);
  const muted = volume === 0 || off || gameMuted;

  // The level of the whole player, so a sound that is already running stops too.
  useEffect(() => player?.setVolume(muted ? 0 : gainOf(volume)), [muted, volume, player]);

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

  const setAmbience = useCallback<Feedback["setAmbience"]>(
    (scene) => player?.ambience(scene),
    [player],
  );

  const setLoop = useCallback<Feedback["setLoop"]>((sound) => player?.loop(sound), [player]);
  const fadeOut = useCallback<Feedback["fadeOut"]>((cues) => player?.fadeOut?.(cues), [player]);

  const value = useMemo<Feedback>(() => {
    const setVolume = (next: number) => {
      // At once, so a sound in the same tap already has the new volume.
      player?.setVolume(gainOf(next));
      // Who moves the slider wants to hear it, also in a game that was muted.
      setSaved((now) => ({
        ...now,
        volume: next,
        off: false,
        mutedGames: now.mutedGames.filter((id) => id !== gameId),
      }));
    };
    const keepVolume = () =>
      setSaved((now) => (now.volume > 0 ? { ...now, lastVolume: now.volume } : now));
    return {
      available: player !== undefined,
      canVibrate: player?.canVibrate ?? false,
      volume,
      muted,
      openGame,
      vibration,
      play,
      vibrate,
      setAmbience,
      setLoop,
      fadeOut,
      setVolume,
      keepVolume,
      toggleMute: () => {
        if (!muted) {
          player?.setVolume(0);
          setSaved((now) =>
            gameId === null
              ? { ...now, off: true }
              : { ...now, mutedGames: [...now.mutedGames, gameId] },
          );
          return;
        }
        const next = volume === 0 ? saved.lastVolume : volume;
        player?.setVolume(gainOf(next));
        setSaved((now) => ({
          ...now,
          volume: next,
          off: false,
          mutedGames: now.mutedGames.filter((id) => id !== gameId),
        }));
      },
      setVibration: (on) => setSaved((now) => ({ ...now, vibration: on })),
    };
  }, [
    gameId,
    muted,
    volume,
    play,
    player,
    saved.lastVolume,
    setAmbience,
    setLoop,
    fadeOut,
    setSaved,
    vibrate,
    vibration,
  ]);

  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>;
}
