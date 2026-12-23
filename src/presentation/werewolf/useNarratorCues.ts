import { useEffect, useRef, useState } from "react";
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

/** How long the sound of the nightfall is heard; the howl waits for it when the werewolves are the first call. */
const nightfallSeconds = 3;

interface CalledStep {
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
export function useNarratorCues(state: WerewolfState, step: CalledStep = {}): Veil | null {
  const { wolves = false, shot = false } = step;
  const phase = phaseOf(state);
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
  const nightfall = useRef(0);
  useEffect(() => {
    if (time === "night") nightfall.current = Date.now();
    if (time) play(time);
  }, [play, time, veilPhase]);

  // Once a night. A game that is opened in the middle of the call stays silent.
  const howled = useRef(wolves ? state.night : 0);
  useEffect(() => {
    if (!wolves || howled.current >= state.night) return;
    howled.current = state.night;
    play("howl", Math.max(0, nightfallSeconds - (Date.now() - nightfall.current) / 1000));
  }, [play, state.night, wolves]);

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
    if (state.status === "finished") return;
    if (state.status === "morning" && werewolfAnnouncement(state).length > 0) play("death", 1.6);
    if (last.status === "vote" && state.status === "exile") play("death");
  }, [phase, play, state]);

  return shown.veil;
}
