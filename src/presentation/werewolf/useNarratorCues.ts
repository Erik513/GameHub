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
const dawnMilliseconds = 6000;

/** How long the gavel is heard before the bell begins. */
const verdictSeconds = 1.3;

/** A moment between the shot of the hunter and the bell, when the narrator goes on at once. */
const shotSeconds = 1;

/**
 * How many people of the announcement are dead for good: one toll each. The hunter is not among them: he still shoots,
 * and the bell for him follows the shot.
 */
function deadNow(state: WerewolfState): number {
  const hunter = state.players?.find((player) => player.role === "hunter")?.name;
  return werewolfAnnouncement(state).filter(({ name }) => name !== hunter).length;
}

/** The time from one toll to the next, so they can be counted. */
const tollSeconds = 2.5;
/** How long the nightfall and the sunrise are seen before they are heard. */
const sceneSoundSeconds = 2.5;

/**
 * Who has left the game by the votes of this day: everybody, and those the bell tolls for (not the hunter). The result
 * of a vote is entered at once, so there is no step of its own that could be heard.
 */
function votedOut(state: WerewolfState): { readonly all: number; readonly tolled: number } {
  const hunter = state.players?.find((player) => player.role === "hunter")?.name;
  const names = (state.history ?? []).flatMap((entry) =>
    entry.kind === "death" && entry.phase === "exile" && entry.night === state.night
      ? [entry.player]
      : [],
  );
  return { all: names.length, tolled: names.filter((name) => name !== hunter).length };
}

interface CalledStep {
  /** The roles are dealt, but the narrator has not begun the game yet: it is not night. */
  readonly waiting?: boolean;
  /** The role that is called: its card is open. The drunk is called when he learns his role. */
  readonly called?: CardRoleSymbol | "drunk" | undefined;
  /** The roles whose choice of this night the narrator has confirmed. */
  readonly decided?: readonly (CardRoleSymbol | "drunk")[];
  /** What repeats behind the call of a role that has not decided yet. */
  readonly loop?: LoopSound | null;
  /** How far the narrator has come; it gets smaller on the way back. */
  readonly position?: number;
  /** The narrator has confirmed whom the hunter shoots. */
  readonly shot?: boolean;
  /** How many leave with that shot: the hunter and everybody who goes with it. */
  readonly shotDead?: number;
}

/** How a call is heard; the narrator calls the role aloud anyway, so the sound tells nobody anything. */
const callSounds: Partial<Record<CardRoleSymbol | "drunk", SoundCue>> = {
  lovers: "love",
  magician: "hmm",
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

/** Everything that belongs to one role: it dies away when the narrator leaves that role. */
const roleCues: readonly SoundCue[] = [
  ...Object.values(callSounds),
  ...Object.values(choiceSounds),
  "shot",
];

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
  const {
    waiting = false,
    called,
    decided,
    shot = false,
    shotDead = 1,
    loop = null,
    position = 0,
  } = step;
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

  const { play, fadeOut, setAmbience, setLoop } = useFeedback();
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
  // Each nightfall and sunrise is heard once, also when the narrator goes back and forward again.
  const heardScene = useRef(0);
  useEffect(() => {
    if (!time || veilPhase === undefined || heardScene.current >= veilPhase) return;
    heardScene.current = veilPhase;
    // First the picture, then its sound.
    signal(time, sceneSoundSeconds);
  }, [signal, time, veilPhase]);

  // The background of the night and of the day, from their scene on until the next one or the end of the game.
  const ambience =
    !wanted.ambience || phase === 0 || state.status === "finished"
      ? null
      : phase % 2
        ? "day"
        : "night";
  // While its scene is up, the old background goes on until the fanfare, so there is no silence in between; then it
  // fades out under it while the new one comes in.
  useEffect(() => {
    if (!time || !ambience) return setAmbience(ambience);
    const timer = window.setTimeout(() => setAmbience(ambience), sceneSoundSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [ambience, setAmbience, time]);
  useEffect(() => () => setAmbience(null), [setAmbience]);

  // It runs for as long as the role has not decided.
  const running = wanted.roles && !covered ? loop : null;
  useEffect(() => setLoop(running), [running, setLoop]);
  useEffect(() => () => setLoop(null), [setLoop]);

  // Declared before the sounds below, so what starts together with the next role is not cut.
  const roleUp = useRef(called);
  useEffect(() => {
    if (roleUp.current === called) return;
    roleUp.current = called;
    fadeOut(roleCues);
  }, [called, fadeOut]);

  // Once for every call and every choice, after the scene of the nightfall. A game that is opened in the middle of a
  // call stays silent, and so does the way back; what comes after the role gone back to is heard again on the way on.
  // Every sound is remembered with its night and the place where it was heard.
  const [first] = useState(() => [
    ...(called ? [[`call ${called}`, { at: position, night: state.night }] as const] : []),
    ...(decided ?? []).map(
      (role) => [`choice ${role}`, { at: position, night: state.night }] as const,
    ),
  ]);
  const heard = useRef(new Map<string, { at: number; night: number }>(first));
  // On the way back everything heard further on is as if it had not happened, and what the narrator lands on stays
  // silent, whether it was heard in this view or not (it may have been opened further on).
  const lastPosition = useRef(position);
  useEffect(() => {
    const back = position < lastPosition.current;
    lastPosition.current = position;
    if (!back) return;
    for (const [key, { at }] of heard.current) if (at > position) heard.current.delete(key);
    const landed = [
      ...(called ? [`call ${called}`] : []),
      ...(decided ?? []).map((role) => `choice ${role}`),
    ];
    for (const key of landed) {
      if ((heard.current.get(key)?.night ?? 0) < state.night)
        heard.current.set(key, { at: position, night: state.night });
    }
  }, [called, decided, position, state.night]);
  const once = useCallback(
    (key: string, cue: SoundCue | undefined) => {
      if (!cue || (heard.current.get(key)?.night ?? 0) >= state.night) return;
      heard.current.set(key, { at: position, night: state.night });
      roleSound(cue);
    },
    [position, roleSound, state.night],
  );
  useEffect(() => {
    if (called && !covered) once(`call ${called}`, callSounds[called]);
  }, [called, covered, once]);
  // A string, so the effect only runs when the choices change and not with every new list.
  const chosen = (decided ?? []).join(" ");
  useEffect(() => {
    const roles = chosen ? (chosen.split(" ") as (CardRoleSymbol | "drunk")[]) : [];
    // A choice taken back while its role is up sounds again when it is made again.
    if (called && !roles.includes(called)) heard.current.delete(`choice ${called}`);
    for (const role of roles) once(`choice ${role}`, choiceSounds[role]);
  }, [called, chosen, once]);

  // The dead of the night, once a morning: the bell sounds as the sunrise clears and they come into sight, or at once
  // when the scene is tapped away before.
  const tolled = useRef(state.status === "morning" ? phase : -1);
  useEffect(() => {
    if (state.status !== "morning" || tolled.current >= phase) return;
    const toll = () => {
      tolled.current = phase;
      // Only the sunrise ends with the crows.
      const dead = deadNow(state);
      for (let i = 0; i < dead; i++)
        signal(i === dead - 1 ? "lastDeath" : "death", i * tollSeconds);
    };
    if (!covered) {
      toll();
      return;
    }
    const timer = window.setTimeout(toll, dawnMilliseconds);
    return () => window.clearTimeout(timer);
  }, [covered, phase, signal, state]);

  // A shot that is taken back and confirmed again is heard again.
  const fired = useRef(shot ? phase : -1);
  // The bell of this shot has rung, so it does not ring again when the narrator goes on.
  const rung = useRef(-1);
  useEffect(() => {
    if (!shot) fired.current = -1;
    if (!shot || fired.current === phase) return;
    fired.current = phase;
    rung.current = phase;
    roleSound("shot");
    for (let i = 0; i < shotDead; i++) signal("death", shotSeconds + i * tollSeconds);
  }, [phase, roleSound, shot, shotDead, signal]);

  const before = useRef({ phase, status: state.status, voted: votedOut(state) });
  useEffect(() => {
    const last = before.current;
    const voted = votedOut(state);
    before.current = { phase, status: state.status, voted };
    if (last.status === state.status || phase < last.phase) return;
    // The end has its own fanfare.
    // The gavel closes the vote, the bell follows it.
    if (last.status === "vote" && state.status !== "finished" && voted.all > last.voted.all) {
      signal("verdict");
      for (let i = 0; i < voted.tolled - last.voted.tolled; i++)
        signal("death", verdictSeconds + i * tollSeconds);
    }
    // The hunter has passed and is gone now (after a shot the bell has rung already); not on the way back to the
    // morning or the exile.
    if (
      last.status === "hunter" &&
      rung.current !== last.phase &&
      !["morning", "exile", "drunkHunter", "finished"].includes(state.status)
    ) {
      // The hunter himself and everybody who goes with his shot.
      const dead = 1 + (state.shotDeaths?.length ?? 0);
      for (let i = 0; i < dead; i++) signal("death", shotSeconds + i * tollSeconds);
    }
  }, [phase, signal, state]);

  return { veil: shown.veil, closeVeil };
}
