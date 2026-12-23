import { useCallback, useEffect, useRef, useState } from "react";
import { isDayStep } from "../../business/games/werewolf/narratorGuide";
import {
  werewolfAnnouncement,
  type WerewolfState,
} from "../../business/games/werewolf/stateMachine";
import { useFeedback } from "../game-kit";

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

  const { play } = useFeedback();
  const time = shown.veil?.time;
  const veilPhase = shown.veil?.phase;
  const covered = shown.veil !== null;
  const closeVeil = useCallback(() => setShown((current) => ({ ...current, veil: null })), []);
  useEffect(() => {
    if (time) play(time);
  }, [play, time, veilPhase]);

  // Once a night, after the scene of the nightfall. A game that is opened in the middle of the call stays silent.
  const howled = useRef(wolves ? state.night : 0);
  useEffect(() => {
    if (!wolves || covered || howled.current >= state.night) return;
    howled.current = state.night;
    play("howl");
  }, [covered, play, state.night, wolves]);

  // The dead of the night: the bell follows the sunrise, once a morning.
  const tolled = useRef(state.status === "morning" ? phase : -1);
  useEffect(() => {
    if (state.status !== "morning" || covered || tolled.current >= phase) return;
    tolled.current = phase;
    if (werewolfAnnouncement(state).length > 0) play("death", deathDelaySeconds);
  }, [covered, phase, play, state]);

  // Once a day or night: a shot that is taken back and confirmed again is not fired twice.
  const fired = useRef(shot ? phase : -1);
  useEffect(() => {
    if (!shot || fired.current === phase) return;
    fired.current = phase;
    play("shot");
  }, [phase, play, shot]);

  const before = useRef({ phase, status: state.status });
  useEffect(() => {
    const last = before.current;
    before.current = { phase, status: state.status };
    if (last.status === state.status || phase < last.phase) return;
    // The end has its own fanfare.
    if (last.status === "vote" && state.status === "exile") play("death");
  }, [phase, play, state]);

  return { veil: shown.veil, closeVeil };
}
