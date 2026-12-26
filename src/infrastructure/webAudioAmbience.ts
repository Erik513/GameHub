import ambienceDay1Url from "../assets/sounds/ambience-day-1.mp3";
import ambienceDay2Url from "../assets/sounds/ambience-day-2.mp3";
import ambienceDay3Url from "../assets/sounds/ambience-day-3.mp3";
import ambienceDay4Url from "../assets/sounds/ambience-day-4.mp3";
import ambienceDay5Url from "../assets/sounds/ambience-day-5.mp3";
import ambienceDay6Url from "../assets/sounds/ambience-day-6.mp3";
import ambienceDay7Url from "../assets/sounds/ambience-day-7.mp3";
import ambienceNight1Url from "../assets/sounds/ambience-night-1.mp3";
import ambienceNight2Url from "../assets/sounds/ambience-night-2.mp3";
import ambienceNight3Url from "../assets/sounds/ambience-night-3.mp3";
import type { Ambience } from "../business/shared/feedback";

/**
 * The background of a scene: one of its recordings, picked by pure chance (the same one can follow itself), started at
 * a random place. It is never silent, but every now and then a little louder or quieter. A while later it changes to
 * another recording of the scene, in a quiet moment so it is hardly noticed. Night and day have their own players, so
 * one fades out while the other fades in. The recordings are long, so they are streamed and not decoded as a whole.
 * Two players take turns, so one place or recording fades into the next.
 */
/** The recordings are numbered per scene; THIRD_PARTY_NOTICES.md says which is which. */
const scenes: Record<Ambience, readonly string[]> = {
  day: [
    ambienceDay1Url,
    ambienceDay2Url,
    ambienceDay3Url,
    ambienceDay4Url,
    ambienceDay5Url,
    ambienceDay6Url,
    ambienceDay7Url,
  ],
  night: [ambienceNight1Url, ambienceNight2Url, ambienceNight3Url],
};

/**
 * Makes the recordings about equally loud (measured), so none stands out and a change is not heard as a jump. The ones
 * with loud calls (day 4, night 2) are set by their calls.
 */
const trims: Record<string, number> = {
  [ambienceDay1Url]: 1.62,
  [ambienceDay2Url]: 0.67,
  [ambienceDay3Url]: 0.88,
  [ambienceDay4Url]: 0.033,
  [ambienceDay5Url]: 7.7,
  [ambienceDay6Url]: 1.12,
  [ambienceDay7Url]: 0.2,
  [ambienceNight1Url]: 0.71,
  [ambienceNight2Url]: 0.061,
  [ambienceNight3Url]: 2.16,
};

/** The quietest and the loudest a background gets, as parts of the volume of the app. */
const softest = 0.3;
const loudest = 0.8;
/** How long one loudness is kept, in seconds, at least and at most. */
const shortest = 10;
const longest = 30;
/** After how long another recording takes over, in seconds; it waits for a quiet moment. */
const soonestChange = 60;
const latestChange = 150;

const stepMilliseconds = 100;
/** How long a change of loudness and the change back to the beginning of a recording take. */
const fadeSeconds = 5;

/** How long the background of a scene that is over takes to fade out, under the signal of the next one. */
const endSeconds = 4;

/** What is left of the background under a sound of a role, and how long the way there and back takes. */
const softened = 0.25;
const softenSeconds = 1.2;
const returnSeconds = 2.5;

/** A tiny silent sound: played inside the first touch, it lets a player start later without one (Safari). */
const silence =
  "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==";

const between = (least: number, most: number) => least + Math.random() * (most - least);

interface Deck {
  readonly element: HTMLAudioElement;
  readonly gain: GainNode;
}

export interface AmbiencePlayer {
  /** Call inside a touch or key press. */
  unlock(): void;
  /** Starts the background of the scene, or ends it with `null`. */
  play(scene: Ambience | null): void;
  /** Turns the background down while another sound carries the scene, and up again after it. */
  soften(quiet: boolean): void;
}

export function createAmbiencePlayer(
  target: Window & typeof globalThis,
  output: () => { readonly context: AudioContext; readonly master: GainNode } | undefined,
): AmbiencePlayer {
  let decks: Record<Ambience, readonly [Deck, Deck]> | undefined;
  let stop: ((atOnce?: boolean) => void) | undefined;
  /** The scenes that are still fading out. */
  const fading = new Map<Ambience, number>();
  let current: Ambience | null = null;
  // The part of its loudness the background gets, and the part it is on its way to.
  let share = 1;
  let wantedShare = 1;
  const loaded = new Map<string, Promise<string | undefined>>();

  /** As a whole file in memory: it comes from the cache of the app and can be searched without the network. */
  function load(url: string): Promise<string | undefined> {
    let source = loaded.get(url);
    if (!source) {
      source = target
        .fetch(url)
        .then(async (response) => target.URL.createObjectURL(await response.blob()))
        .catch(() => {
          loaded.delete(url);
          return undefined;
        });
      loaded.set(url, source);
    }
    return source;
  }

  function createDecks(): Record<Ambience, readonly [Deck, Deck]> | undefined {
    const stage = output();
    if (!stage || typeof target.Audio !== "function") return undefined;
    const deck = (): Deck => {
      const element = new target.Audio(silence);
      const gain = stage.context.createGain();
      gain.gain.value = 0;
      stage.context.createMediaElementSource(element).connect(gain);
      gain.connect(stage.master);
      // Refused outside of a touch: then it simply stays silent.
      void element.play()?.catch(() => undefined);
      return { element, gain };
    };
    try {
      return (decks ??= { day: [deck(), deck()], night: [deck(), deck()] });
    } catch {
      return undefined;
    }
  }

  const start = (element: HTMLAudioElement) => void element.play()?.catch(() => undefined);

  function run(scene: Ambience, players: readonly [Deck, Deck]): (atOnce?: boolean) => void {
    target.clearInterval(fading.get(scene));
    const urls = scenes[scene];
    const pick = (from: readonly string[]) => from[Math.floor(Math.random() * from.length)]!;
    let playing = pick(urls);
    // The recording on each of the two players, for its trim.
    const loudnessOf: [number, number] = [1, 1];
    let timer: number | undefined;
    let ended = false;
    let active = 0;
    // How far the running player has taken over from the other one.
    let cross = 1;
    let level = 0;
    let wanted = between(softest, loudest);
    let left = between(shortest, longest);
    let loading = false;
    let since = 0;
    let changeAfter = between(soonestChange, latestChange);

    /** Starts the recording on the player, at a random place. */
    const bring = ({ element, gain }: Deck, url: string, started: () => void) => {
      loading = true;
      loudnessOf[element === players[0].element ? 0 : 1] = trims[url] ?? 1;
      void load(url).then((source) => {
        if (ended || !source) return;
        gain.gain.value = 0;
        element.src = source;
        element.onloadedmetadata = () => {
          element.onloadedmetadata = null;
          if (ended) return;
          element.currentTime = Math.random() * Math.max(0, element.duration - 2 * fadeSeconds);
          start(element);
          loading = false;
          started();
        };
      });
    };

    /** Fades over to the recording on the other player. */
    const handOver = (url: string) =>
      bring(players[1 - active]!, url, () => {
        active = 1 - active;
        cross = 0;
        playing = url;
      });

    const step = () => {
      const seconds = stepMilliseconds / 1000;
      const change = seconds / fadeSeconds;
      left -= seconds;
      since += seconds;
      if (left <= 0) {
        wanted = between(softest, loudest);
        left = between(shortest, longest);
      }
      const settled = cross >= 1 && !loading;
      const others = urls.filter((url) => url !== playing);
      if (settled && others.length > 0 && since > changeAfter) {
        // Down to the quietest, and only there the other recording comes in.
        wanted = softest;
        left = Math.max(left, 2 * fadeSeconds);
        if (level <= softest + change) {
          since = 0;
          changeAfter = between(soonestChange, latestChange);
          handOver(pick(others));
        }
      }
      level += Math.max(-change, Math.min(change, wanted - level));
      const { element } = players[active]!;
      // Early enough to be loaded before the end; any recording of the scene can follow, also the same again.
      if (settled && !loading && element.duration - element.currentTime < 1.5 * fadeSeconds) {
        handOver(pick(urls));
      }
      cross = Math.min(1, cross + change);
      const other = 1 - active;
      const most =
        (seconds / (wantedShare < share ? softenSeconds : returnSeconds)) * (1 - softened);
      share += Math.max(-most, Math.min(most, wantedShare - share));
      players[active]!.gain.gain.value = share * level * cross * loudnessOf[active]!;
      players[other]!.gain.gain.value = share * level * (1 - cross) * loudnessOf[other]!;
    };

    for (const { gain } of players) gain.gain.value = 0;
    bring(players[0], playing, () => (timer = target.setInterval(step, stepMilliseconds)));

    const silenceAll = () => {
      for (const { element, gain } of players) {
        gain.gain.value = 0;
        element.pause();
      }
    };

    return (atOnce = false) => {
      ended = true;
      if (timer !== undefined) target.clearInterval(timer);
      for (const { element } of players) element.onloadedmetadata = null;
      if (atOnce) return silenceAll();
      const from = players.map(({ gain }) => gain.gain.value);
      let rest = 1;
      const fade = target.setInterval(() => {
        rest -= stepMilliseconds / 1000 / endSeconds;
        players.forEach(({ gain }, index) => (gain.gain.value = from[index]! * Math.max(0, rest)));
        if (rest > 0) return;
        target.clearInterval(fade);
        silenceAll();
      }, stepMilliseconds);
      fading.set(scene, fade);
    };
  }

  // Nothing plays on while the app is not on the screen.
  target.document?.addEventListener("visibilitychange", () => {
    const scene = current;
    if (!scene) return;
    stop?.(true);
    stop = undefined;
    if (target.document.visibilityState === "visible" && decks) stop = run(scene, decks[scene]);
  });

  return {
    unlock() {
      createDecks();
    },
    play(scene) {
      if (scene === current && (stop || scene === null)) return;
      stop?.();
      stop = undefined;
      current = scene;
      if (!scene) return;
      // A new scene starts as loud as it is meant to be at this moment.
      share = wantedShare;
      const players = createDecks();
      if (players) stop = run(scene, players[scene]);
    },
    soften(quiet) {
      wantedShare = quiet ? softened : 1;
    },
  };
}
