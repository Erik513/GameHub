import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { isDayStep } from "../../business/games/werewolf/narratorGuide";
import type { CardRoleSymbol } from "../../business/games/werewolf/narratorCard";
import {
  werewolfAnnouncement,
  type WerewolfState,
} from "../../business/games/werewolf/stateMachine";
import { useFeedback } from "../game-kit";
import type { LoopSound, SoundCue } from "../../business/shared/feedback";
import { WerewolfSoundsContext } from "./werewolfSounds";

interface Veil {
  readonly phase: number;
  readonly time: "day" | "night" | "rest";
  /** The role that follows the rest. */
  readonly role?: string;
}

/** Grows with every night and every day of the game; going back makes it smaller. */
function phaseOf(state: WerewolfState): number {
  return state.status === "roles" ? 0 : state.night * 2 + (isDayStep(state) ? 1 : 0);
}

/** When the sunrise scene starts to clear and the dead can be seen behind it, after its beginning. */
const dawnMilliseconds = 4800;

/** How long the gavel is heard before the bell begins. */
const verdictSeconds = 1.3;

interface CalledStep {
  /** The roles are dealt, but the narrator has not begun the game yet: it is not night. */
  readonly waiting?: boolean;
  /** The role that is called: its card is open. The drunk is called when he learns his role. */
  readonly called?: CardRoleSymbol | "drunk" | undefined;
  /** The call is only for show: the drunk does not know this role yet, so there is nothing to decide. */
  readonly cover?: boolean;
  /** The roles whose choice of this night the narrator has confirmed. */
  readonly decided?: readonly (CardRoleSymbol | "drunk")[];
  /** What repeats behind the call of a role that has not decided yet. */
  readonly loop?: LoopSound | null;
  /** The narrator has confirmed whom the hunter shoots. */
  readonly shot?: boolean;
}

/** How a call is heard; the narrator calls the role aloud anyway, so the sound tells nobody anything. */
const callSounds: Partial<Record<CardRoleSymbol | "drunk", SoundCue>> = {
  cupid: "bow",
  drunk: "bottles",
  lovers: "love",
  mayor: "creak",
  paranormalInvestigator: "ponder",
  witch: "cackle",
  wolf: "howl",
};

/**
 * Heard once the choice is made. A call for show has no choice, so there it follows when the narrator goes on; silence
 * would give the drunk away.
 */
const choiceSounds: Partial<Record<CardRoleSymbol | "drunk", SoundCue>> = {
  apprenticeSeer: "vision",
  bodyguard: "door",
  cupid: "arrows",
  drunk: "swallow",
  nightGuest: "door",
  seer: "vision",
  spellcaster: "hush",
  wolf: "attack",
};

/**
 * The sounds of the narrator's game. The others have their eyes closed, so only what everybody may know is heard: the
 * night falls, a role is called (the narrator calls it aloud anyway), the morning comes, somebody is dead,
 * the vote is over, the hunter shoots. Never a sound for a choice at night, and none when the narrator goes back
 * (nobody may hear the morning while they sleep again).
 */
export function useNarratorCues(
  state: WerewolfState,
  step: CalledStep = {},
): { readonly veil: Veil | null; readonly closeVeil: () => void } {
  const { waiting = false, called, cover = false, decided, shot = false, loop = null } = step;
  const phase = waiting ? 0 : phaseOf(state);
  // `calls` are the roles called in this phase: the last one is the one that is up.
  const [shown, setShown] = useState<{
    readonly phase: number;
    readonly calls: readonly string[];
    readonly up: string | undefined;
    readonly veil: Veil | null;
  }>({ phase, calls: called ? [called] : [], up: called, veil: null });
  if (shown.phase !== phase) {
    setShown({
      phase,
      calls: called ? [called] : [],
      up: called,
      veil: phase > shown.phase ? { phase, time: phase % 2 ? "day" : "night" } : null,
    });
  } else if (called && called !== shown.up) {
    const fresh = !shown.calls.includes(called);
    // A short rest between one role of the night and the next one; none before the first and none on the way back.
    const rest = fresh && shown.calls.length > 0 && phase > 0 && phase % 2 === 0;
    setShown({
      phase,
      calls: fresh ? [...shown.calls, called] : shown.calls,
      up: called,
      veil: rest ? { phase, time: "rest", role: called } : null,
    });
  }

  const { play, setAmbience, setLoop } = useFeedback();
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
  // The scene of the nightfall or the sunrise; the rest between two roles is silent.
  const time = shown.veil?.time === "rest" ? undefined : shown.veil?.time;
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

  // It runs for as long as the role has not decided.
  const running = wanted.roles && !covered ? loop : null;
  useEffect(() => setLoop(running), [running, setLoop]);
  useEffect(() => () => setLoop(null), [setLoop]);

  // Once a night for every call and every choice, after the scene of the nightfall. A game that is opened in the middle
  // of a call stays silent, and so does the way back.
  const [first] = useState(() => [
    ...(called ? [[`call ${called}`, state.night] as const] : []),
    ...(decided ?? []).map((role) => [`choice ${role}`, state.night] as const),
  ]);
  const heard = useRef(new Map<string, number>(first));
  const once = useCallback(
    (key: string, cue: SoundCue | undefined) => {
      if (!cue || (heard.current.get(key) ?? 0) >= state.night) return;
      heard.current.set(key, state.night);
      roleSound(cue);
    },
    [roleSound, state.night],
  );
  useEffect(() => {
    if (called && !covered) once(`call ${called}`, callSounds[called]);
  }, [called, covered, once]);
  // A string, so the effect only runs when the choices change and not with every new list.
  const chosen = (decided ?? []).join(" ");
  useEffect(() => {
    for (const role of chosen ? (chosen.split(" ") as (CardRoleSymbol | "drunk")[]) : [])
      once(`choice ${role}`, choiceSounds[role]);
  }, [chosen, once]);
  const lastCall = useRef({ called, cover, night: state.night });
  useEffect(() => {
    const last = lastCall.current;
    lastCall.current = { called, cover, night: state.night };
    // The call for show is over: the narrator has gone on, in the same night.
    if (last.cover && last.called && last.called !== called && last.night === state.night)
      once(`choice ${last.called}`, choiceSounds[last.called]);
  }, [called, cover, once, state.night]);

  // The dead of the night, once a morning: the bell sounds as the sunrise clears and they come into sight, or at once
  // when the scene is tapped away before.
  const tolled = useRef(state.status === "morning" ? phase : -1);
  useEffect(() => {
    if (state.status !== "morning" || tolled.current >= phase) return;
    const toll = () => {
      tolled.current = phase;
      if (werewolfAnnouncement(state).length > 0) signal("death");
    };
    if (!covered) {
      toll();
      return;
    }
    const timer = window.setTimeout(toll, dawnMilliseconds);
    return () => window.clearTimeout(timer);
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
    // The gavel closes the vote, the bell follows it.
    if (last.status === "vote" && state.status === "exile") {
      signal("verdict");
      signal("death", verdictSeconds);
    }
  }, [phase, signal, state]);

  return { veil: shown.veil, closeVeil };
}
