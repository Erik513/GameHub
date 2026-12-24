import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { isDayStep } from "../../business/games/werewolf/narratorGuide";
import {
  werewolfAnnouncement,
  type WerewolfState,
} from "../../business/games/werewolf/stateMachine";
import { useFeedback } from "../game-kit";
import { WerewolfSoundsContext } from "./werewolfSounds";

interface Veil {
  readonly phase: number;
  readonly time: "day" | "night";
}

/** Grows with every night and every day of the game; going back makes it smaller. */
function phaseOf(state: WerewolfState): number {
  return state.status === "roles" ? 0 : state.night * 2 + (isDayStep(state) ? 1 : 0);
}

/** The breath between the sunrise scene and the bell for the dead. */
const deathDelaySeconds = 1.5;

interface CalledStep {
  /** The roles are dealt, but the narrator has not begun the game yet: it is not night. */
  readonly waiting?: boolean;
  /** The werewolves are called (their card is open). */
  readonly wolves?: boolean;
  /** The narrator has confirmed whom the hunter shoots. */
  readonly shot?: boolean;
}

/**
 * The sounds of the narrator's game. The others have their eyes closed, so only what everybody may know is heard: the
 * night falls, the werewolves are called (the narrator calls them aloud anyway), the morning comes, somebody is dead,
 * the vote is over, the hunter shoots. Never a sound for a choice at night, and none when the narrator goes back
 * (nobody may hear the morning while they sleep again).
 */
export function useNarratorCues(
  state: WerewolfState,
  step: CalledStep = {},
): { readonly veil: Veil | null; readonly closeVeil: () => void } {
  const { waiting = false, wolves = false, shot = false } = step;
  const phase = waiting ? 0 : phaseOf(state);
  const [shown, setShown] = useState<{ readonly phase: number; readonly veil: Veil | null }>({
    phase,
    veil: null,
  });
  if (shown.phase !== phase) {
    setShown({
      phase,
      veil: phase > shown.phase ? { phase, time: phase % 2 ? "day" : "night" } : null,
    });
  }

  const { play, setAmbience } = useFeedback();
  // What the narrator switched off in the configuration of the game.
  const wanted = useContext(WerewolfSoundsContext);
  const signal = useCallback<typeof play>(
    (cue, delaySeconds) => {
      if (wanted.signals) play(cue, delaySeconds);
    },
    [play, wanted.signals],
  );
  const roleSound = useCallback<typeof play>(
    (cue) => {
      if (wanted.roles) play(cue);
    },
    [play, wanted.roles],
  );
  const time = shown.veil?.time;
  const veilPhase = shown.veil?.phase;
  const covered = shown.veil !== null;
  const closeVeil = useCallback(() => setShown((current) => ({ ...current, veil: null })), []);
  useEffect(() => {
    if (time) signal(time);
  }, [signal, time, veilPhase]);

  // The background of the night and of the day, from their scene on until the next one or the end of the game.
  const ambience =
    !wanted.ambience || phase === 0 || state.status === "finished"
      ? null
      : phase % 2
        ? "day"
        : "night";
  useEffect(() => setAmbience(ambience), [ambience, setAmbience]);
  useEffect(() => () => setAmbience(null), [setAmbience]);

  // Once a night, after the scene of the nightfall. A game that is opened in the middle of the call stays silent.
  const howled = useRef(wolves ? state.night : 0);
  useEffect(() => {
    if (!wolves || covered || howled.current >= state.night) return;
    howled.current = state.night;
    roleSound("howl");
  }, [covered, roleSound, state.night, wolves]);

  // The dead of the night: the bell follows the sunrise, once a morning.
  const tolled = useRef(state.status === "morning" ? phase : -1);
  useEffect(() => {
    if (state.status !== "morning" || covered || tolled.current >= phase) return;
    tolled.current = phase;
    if (werewolfAnnouncement(state).length > 0) signal("death", deathDelaySeconds);
  }, [covered, phase, signal, state]);

  // Once a day or night: a shot that is taken back and confirmed again is not fired twice.
  const fired = useRef(shot ? phase : -1);
  useEffect(() => {
    if (!shot || fired.current === phase) return;
    fired.current = phase;
    roleSound("shot");
  }, [phase, roleSound, shot]);

  const before = useRef({ phase, status: state.status });
  useEffect(() => {
    const last = before.current;
    before.current = { phase, status: state.status };
    if (last.status === state.status || phase < last.phase) return;
    // The end has its own fanfare.
    if (last.status === "vote" && state.status === "exile") signal("death");
  }, [phase, signal, state]);

  return { veil: shown.veil, closeVeil };
}
