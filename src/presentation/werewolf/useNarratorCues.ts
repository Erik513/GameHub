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

/**
 * The sounds of the narrator's game. The others have their eyes closed, so only what everybody may know is heard: the
 * night falls, the morning comes, somebody is dead, the vote is over. Never a sound for a role or for a choice at
 * night, and none when the narrator goes back (nobody may hear the morning while they sleep again).
 */
export function useNarratorCues(state: WerewolfState): Veil | null {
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
  useEffect(() => {
    if (time) play(time);
  }, [play, time, veilPhase]);

  const before = useRef({ phase, status: state.status });
  useEffect(() => {
    const last = before.current;
    before.current = { phase, status: state.status };
    if (last.status === state.status || phase < last.phase) return;
    // The end has its own fanfare.
    if (state.status === "finished") return;
    if (state.status === "morning" && werewolfAnnouncement(state).length > 0) play("death", 1.6);
    if (last.status === "vote" && state.status !== "vote") {
      play("drums");
      if (state.status === "exile") play("death", 1.5);
    }
  }, [phase, play, state]);

  return shown.veil;
}
