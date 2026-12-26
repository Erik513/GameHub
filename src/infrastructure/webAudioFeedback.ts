import arrowNockUrl from "../assets/sounds/effect-arrow-nock.mp3";
import arrowReleaseUrl from "../assets/sounds/effect-arrow-release.mp3";
import gavelUrl from "../assets/sounds/effect-gavel.wav";
import magicianHmmOneUrl from "../assets/sounds/effect-magician-hmm-1.mp3";
import magicianHmmTwoUrl from "../assets/sounds/effect-magician-hmm-2.mp3";
import witchUrl from "../assets/sounds/effect-witch-laugh.mp3";
import keysUrl from "../assets/sounds/effect-keys.mp3";
import loversUrl from "../assets/sounds/effect-lovers-harp.wav";
import ravenBellUrl from "../assets/sounds/effect-raven-bell.wav";
import loveHarpUrl from "../assets/sounds/effect-love-harp.mp3";
import chairUrl from "../assets/sounds/effect-chair-push.mp3";
import hushUrl from "../assets/sounds/effect-hush.mp3";
import magicOneUrl from "../assets/sounds/effect-magic-loop-1.wav";
import magicTwoUrl from "../assets/sounds/effect-magic-loop-2.wav";
import seerUrl from "../assets/sounds/effect-seer-magic.mp3";
import thinkingUrl from "../assets/sounds/effect-thinking-hum.mp3";
import cauldronUrl from "../assets/sounds/effect-cauldron-loop.wav";
import swallowUrl from "../assets/sounds/effect-swallow-ah.mp3";
import wolfAttackUrl from "../assets/sounds/effect-wolf-attack.mp3";
import bottlesUrl from "../assets/sounds/effect-bottles.mp3";
import bowDrawUrl from "../assets/sounds/effect-bow-draw.mp3";
import deathBellUrl from "../assets/sounds/effect-death-bell.wav";
import doorCreakUrl from "../assets/sounds/effect-door-creak.mp3";
import rifleShotUrl from "../assets/sounds/effect-rifle-shot.mp3";
import wolfHowlUrl from "../assets/sounds/effect-wolf-howl.mp3";
import type { Ambience, LoopSound, FeedbackPlayer, SoundCue } from "../business/shared/feedback";
import { createAmbiencePlayer } from "./webAudioAmbience";

/** A piece of a recording: which seconds of the file are played, how loud, and how long it fades out. */
interface Part {
  readonly url: string;
  readonly level: number;
  readonly from?: number;
  /** Without it the file is played to its end. */
  readonly length?: number;
  readonly fade?: number;
  /** The next part begins this long after this one begins, instead of after its end. */
  readonly next?: number;
  /** Slower and deeper below 1. */
  readonly rate?: number;
  /** Cuts off the tones above this pitch, in hertz, where they are sharp. */
  readonly lowpass?: number;
}

/**
 * The cues that are recordings (see THIRD_PARTY_NOTICES.md); all others are calculated. Each cue has one or more
 * variants, picked by chance, and each variant is played part after part. The levels bring them to the loudness of the
 * calculated cues.
 */
const recordings = {
  // The arrows of Cupid, one after the other: an arrow is laid on the bow, the bow is drawn, the arrow leaves it and a fairytale harp carries them off (silent after two seconds).
  arrows: [
    [
      { url: arrowNockUrl, level: 0.61, from: 0.1, length: 0.65, fade: 0.1 },
      { url: bowDrawUrl, level: 0.61, length: 0.55, fade: 0.05 },
      { url: arrowReleaseUrl, level: 0.8, next: 0.45 },
      { url: loveHarpUrl, level: 0.7, length: 2, fade: 0.7 },
    ],
  ],
  cackle: [[{ url: witchUrl, level: 0.065, length: 6, fade: 3.5 }]],
  love: [[{ url: loversUrl, level: 0.2 }]],
  // The magician wakes: one of two short hums of a man; the second file begins with a moment of silence.
  hmm: [
    [{ url: magicianHmmOneUrl, level: 0.47 }],
    [{ url: magicianHmmTwoUrl, level: 0.69, from: 0.3 }],
  ],
  creak: [[{ url: chairUrl, level: 0.24 }]],
  // Slowed down, so the hush lasts longer and sounds more like a whisper.
  hush: [[{ url: hushUrl, level: 0.3, rate: 0.7, lowpass: 5000 }]],
  ponder: [[{ url: thinkingUrl, level: 0.26 }]],
  verdict: [[{ url: gavelUrl, level: 0.3 }]],
  vision: [[{ url: seerUrl, level: 0.26, lowpass: 2500 }]],
  attack: [[{ url: wolfAttackUrl, level: 0.24 }]],
  // The gulp and the "ah"; the file ends with the start of another gulp, which is left out.
  swallow: [[{ url: swallowUrl, level: 0.28, length: 3.45, fade: 0.15 }]],
  // One toll for one person, without crows. It begins with the stroke and rings on under the next one.
  death: [[{ url: deathBellUrl, level: 1.32 }]],
  // The last toll of a morning: the first stroke with its crows, which ring on with the end of the recording.
  lastDeath: [[{ url: ravenBellUrl, level: 1.73 }]],
  door: [[{ url: doorCreakUrl, level: 0.24 }]],
  howl: [[{ url: wolfHowlUrl, level: 0.47 }]],
  shot: [[{ url: rifleShotUrl, level: 1.19 }]],
} satisfies Record<string, readonly (readonly Part[])[]>;
type RecordedCue = keyof typeof recordings;
type CalculatedCue = Exclude<SoundCue, RecordedCue>;

function isRecorded(cue: SoundCue): cue is RecordedCue {
  return cue in recordings;
}

interface ToneOptions {
  readonly type?: OscillatorType;
  readonly gain?: number;
  readonly delay?: number;
  /** The frequency the tone slides to. */
  readonly to?: number;
  readonly attack?: number;
}

interface NoiseOptions extends Omit<ToneOptions, "type"> {
  readonly filter?: BiquadFilterType;
  readonly frequency?: number;
}

/** What all cues of one audio context share: the way to the speaker, a small room and the noise. */
interface Stage {
  readonly context: AudioContext;
  readonly master: GainNode;
  readonly room: ConvolverNode;
  readonly noise: AudioBuffer;
  /** The decoded recordings by address; undefined when one could not be loaded. */
  readonly samples: ReadonlyMap<string, Promise<AudioBuffer | undefined>>;
}

interface Synth {
  readonly tone: (frequency: number, length: number, options?: ToneOptions) => void;
  readonly noise: (length: number, options?: NoiseOptions) => void;
}

/**
 * Makes every cue evenly loud; calibrated by measuring the rendered sounds (ear weighted, loudest fifth of a second).
 * The explosion stays louder than the rest and the swipe of the cards stays quiet on purpose.
 */
/** The sounds that repeat while something is going on; of several, one is picked by chance each time. */
interface Loop {
  readonly url: string;
  readonly level: number;
  /** Stretches of the recording, played one at a time in changing order instead of the whole as a loop. */
  readonly pieces?: readonly (readonly [from: number, to: number])[];
  /** How long it takes to fade out, where the usual time is too long. */
  readonly endSeconds?: number;
  /**
   * Places in the recording where the loop may begin, one picked by chance, so it does not sound the same every time.
   * Each lies in a silent stretch (measured), so no sound begins cut off.
   */
  readonly starts?: readonly number[];
  /** It lets the sound of the waking role be heard first: it begins that much later and swells for so long. */
  readonly after?: number;
  readonly fadeSeconds?: number;
}
const loops: Record<LoopSound, readonly Loop[]> = {
  // The cackle dies away far into the rising cauldron.
  brew: [{ url: cauldronUrl, level: 0.055, after: 2, fadeSeconds: 4 }],
  // The drunk, until he knows who he is. It ends quickly, so his swallow is heard by itself.
  bottles: [
    { url: bottlesUrl, level: 0.32, endSeconds: 0.4, starts: [1.5, 3.8, 5.8, 9.7, 11, 14.5, 16.5] },
  ],
  // Somebody fiddling with keys: a plain loop would be noticed, so quiet pieces follow each other with pauses.
  keys: [
    {
      url: keysUrl,
      level: 0.29,
      pieces: [
        [0.3, 1.1],
        [1.15, 1.9],
        [1.9, 2.95],
        [3.3, 4.15],
        [4.35, 5.1],
        [5.05, 5.7],
      ],
    },
  ],
  magic: [
    { url: magicOneUrl, level: 0.06, after: 0.5, fadeSeconds: 2 },
    { url: magicTwoUrl, level: 0.095, after: 0.5, fadeSeconds: 2 },
  ],
};
const loopFadeSeconds = 0.6;
/** Whatever belongs to a role dies away over the same time when it is left, repeating or not. */
const leaveSeconds = 4;

const levels: Record<CalculatedCue, number> = {
  buzz: 0.4,
  correct: 0.32,
  day: 0.25,
  explosion: 0.1,
  flip: 0.93,
  fuse: 0.55,
  night: 0.25,
  open: 0.34,
  close: 0.34,
  pass: 1.6,
  skip: 1.01,
  swipe: 1.5,
  tick: 0.6,
  timeUp: 0.25,
  turn: 0.26,
  vote: 1.19,
  warning: 1.54,
  win: 0.19,
};

/** A fixed series of numbers between -1 and 1, so the calculated noise and echo sound the same on every device. */
function randomSeries(): () => number {
  let seed = 7;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 1073741824 - 1;
  };
}

function createStage(
  context: AudioContext,
  volume: number,
  load: (url: string) => Promise<Response>,
): Stage {
  const master = context.createGain();
  master.gain.value = volume;
  // Takes the sharp edge off every sound.
  const soften = context.createBiquadFilter();
  soften.type = "lowpass";
  soften.frequency.value = 7500;
  master.connect(soften).connect(context.createDynamicsCompressor()).connect(context.destination);
  const random = randomSeries();
  // A hint of a small room, calculated: quickly fading noise. More sounds like an echo.
  const length = Math.floor(context.sampleRate * 0.4);
  const impulse = context.createBuffer(1, length, context.sampleRate);
  const echo = impulse.getChannelData(0);
  for (let index = 0; index < echo.length; index += 1) {
    echo[index] = random() * (1 - index / length) ** 3;
  }
  const room = context.createConvolver();
  room.buffer = impulse;
  room.connect(master);
  const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const data = noise.getChannelData(0);
  for (let index = 0; index < data.length; index += 1) data[index] = random();
  const decode = async (url: string) => {
    try {
      return await context.decodeAudioData(await (await load(url)).arrayBuffer());
    } catch {
      return undefined;
    }
  };
  const variants: readonly (readonly Part[])[] = Object.values(recordings).flat();
  const urls = [...variants.flat(), ...Object.values(loops).flat()].map(({ url }) => url);
  // A file that serves several sounds is loaded only once.
  const samples = new Map([...new Set(urls)].map((url) => [url, decode(url)]));
  return { context, master, room, noise, samples };
}

/** A recording that is heard or waits for its time, so it can be ended early. */
interface Sounding {
  readonly cue: RecordedCue;
  readonly output: GainNode;
  readonly sources: AudioBufferSourceNode[];
  ended: boolean;
}

/** Plays a recording at its time, or as soon as it is loaded. */
function playRecording(
  stage: Stage,
  cue: RecordedCue,
  delaySeconds: number,
  sounding: Set<Sounding>,
): void {
  const { context } = stage;
  const output = context.createGain();
  output.connect(stage.master);
  const sound: Sounding = { cue, output, sources: [], ended: false };
  sounding.add(sound);
  const at = context.currentTime + delaySeconds;
  const variants: readonly (readonly Part[])[] = recordings[cue];
  const parts = variants[Math.floor(Math.random() * variants.length)]!;
  void Promise.all(parts.map(({ url }) => stage.samples.get(url)!)).then((buffers) => {
    if (sound.ended) return;
    let start = Math.max(at, context.currentTime);
    parts.forEach(({ level, from = 0, length, fade, next, rate = 1, lowpass }, index) => {
      const buffer = buffers[index];
      if (!buffer) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const gain = context.createGain();
      gain.gain.value = level;
      if (length !== undefined && fade !== undefined) {
        gain.gain.setValueAtTime(level, start + length - fade);
        gain.gain.linearRampToValueAtTime(0, start + length);
      }
      if (lowpass === undefined) source.connect(gain).connect(output);
      else {
        const filter = context.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = lowpass;
        source.connect(filter).connect(gain).connect(output);
      }
      source.start(start, from, length);
      sound.sources.push(source);
      start += next ?? length ?? buffer.duration / rate;
    });
    // The last one to end takes the recording off the list.
    const last = sound.sources.at(-1);
    if (last) last.onended = () => sounding.delete(sound);
  });
}

function createSynth(stage: Stage, level: number, offset: number): Synth {
  const { context } = stage;
  const output = context.createGain();
  output.gain.value = level;
  output.connect(stage.master);
  const send = context.createGain();
  send.gain.value = 0.06;
  output.connect(send).connect(stage.room);

  function envelope(at: number, gain: number, length: number, attack: number): GainNode {
    const node = context.createGain();
    node.gain.setValueAtTime(0.0001, at);
    node.gain.exponentialRampToValueAtTime(gain, at + attack);
    node.gain.exponentialRampToValueAtTime(0.0001, at + length);
    node.connect(output);
    return node;
  }

  return {
    tone(frequency, length, { type = "sine", gain = 0.3, delay = 0, to, attack = 0.012 } = {}) {
      const at = context.currentTime + offset + delay;
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, at);
      if (to) oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
      oscillator.connect(envelope(at, gain, length, attack));
      oscillator.start(at);
      oscillator.stop(at + length + 0.05);
    },
    noise(
      length,
      { filter = "lowpass", frequency = 1000, gain = 0.4, delay = 0, to, attack = 0.01 } = {},
    ) {
      const at = context.currentTime + offset + delay;
      const source = context.createBufferSource();
      source.buffer = stage.noise;
      source.loop = true;
      const node = context.createBiquadFilter();
      node.type = filter;
      node.frequency.setValueAtTime(frequency, at);
      if (to) node.frequency.exponentialRampToValueAtTime(to, at + length);
      source.connect(node).connect(envelope(at, gain, length, attack));
      source.start(at);
      source.stop(at + length + 0.05);
    },
  };
}

/** A struck bar of wood or metal: the tone and two overtones that fade quickly. */
function mallet(synth: Synth, frequency: number, delay = 0, length = 0.7, gain = 0.3): void {
  synth.tone(frequency, length, { gain, delay });
  synth.tone(frequency * 2, length * 0.5, { gain: gain * 0.25, delay });
  synth.tone(frequency * 3.9, length * 0.18, { gain: gain * 0.12, delay, attack: 0.004 });
}

/** A soft chord like wind instruments: two slightly different triangles for every note. */
function chord(
  synth: Synth,
  frequencies: readonly number[],
  delay: number,
  length: number,
  gain: number,
  attack = 0.05,
): void {
  for (const frequency of frequencies) {
    synth.tone(frequency, length, { type: "triangle", gain, delay, attack });
    synth.tone(frequency * 1.004, length, { type: "triangle", gain: gain * 0.6, delay, attack });
  }
}

/** How each calculated cue sounds. */
function sound(synth: Synth, cue: CalculatedCue, tock: boolean): void {
  const { tone, noise } = synth;
  switch (cue) {
    case "tick": {
      const pitch = tock ? 1500 : 1200;
      tone(pitch, 0.05, { attack: 0.002 });
      noise(0.018, { filter: "bandpass", frequency: pitch * 1.8, gain: 0.42, attack: 0.002 });
      tone(tock ? 300 : 260, 0.04, { gain: 0.15 });
      return;
    }
    case "fuse":
      noise(0.8, { filter: "bandpass", frequency: 3000, to: 4500, gain: 0.18, attack: 0.15 });
      // The crackle of the burning cord.
      for (let spark = 0; spark < 14; spark += 1) {
        const frequency = 2000 + ((spark * 733) % 2600);
        noise(0.02, {
          filter: "bandpass",
          frequency,
          gain: 0.35,
          delay: spark * 0.05,
          attack: 0.002,
        });
      }
      return;
    case "pass":
      noise(0.2, { filter: "bandpass", frequency: 500, to: 1700, attack: 0.08 });
      return;
    case "swipe":
      // Very quiet: a card sliding over paper.
      noise(0.2, { filter: "bandpass", frequency: 1800, to: 3600, gain: 0.09, attack: 0.09 });
      return;
    case "explosion":
      noise(0.09, { frequency: 6000, gain: 0.7, attack: 0.002 });
      tone(110, 1.1, { to: 32, gain: 0.9 });
      noise(1.9, { frequency: 2200, to: 70, gain: 0.9 });
      noise(1.4, {
        filter: "bandpass",
        frequency: 400,
        to: 120,
        gain: 0.5,
        delay: 0.12,
        attack: 0.1,
      });
      // Falling pieces.
      for (let piece = 0; piece < 10; piece += 1) {
        noise(0.04, {
          filter: "bandpass",
          frequency: 700 + ((piece * 911) % 1800),
          gain: 0.25 - piece * 0.018,
          delay: 0.25 + piece * 0.09 + ((piece * 37) % 50) / 1000,
        });
      }
      return;
    case "correct":
      mallet(synth, 784, 0, 0.5);
      mallet(synth, 1175, 0.09, 0.8);
      return;
    case "skip":
      noise(0.22, { filter: "bandpass", frequency: 1600, to: 500, attack: 0.06 });
      tone(440, 0.22, { to: 330, gain: 0.15 });
      return;
    case "buzz":
      // Two low notes going down.
      [233, 185].forEach((frequency, index) => {
        const delay = index * 0.16;
        tone(frequency, 0.24, { type: "triangle", gain: 0.4, delay });
        tone(frequency / 2, 0.24, { delay });
      });
      return;
    case "warning":
      mallet(synth, 880, 0, 0.22);
      return;
    case "timeUp":
      mallet(synth, 784, 0, 0.6);
      mallet(synth, 659, 0.18, 0.6);
      mallet(synth, 523, 0.36, 1.2);
      chord(synth, [262, 330], 0.36, 1.2, 0.1);
      return;
    case "turn":
      mallet(synth, 523);
      mallet(synth, 659, 0.11);
      mallet(synth, 784, 0.22, 1);
      return;
    case "win":
      mallet(synth, 523);
      mallet(synth, 659, 0.13);
      mallet(synth, 784, 0.26);
      mallet(synth, 1047, 0.39, 1.4);
      chord(synth, [262, 330, 392, 523], 0.39, 1.6, 0.12);
      mallet(synth, 1568, 0.7, 0.7, 0.08);
      mallet(synth, 2093, 0.85, 0.7, 0.08);
      mallet(synth, 1760, 1, 0.7, 0.08);
      // An answer that comes down and a last chord: the game is over, also when it ends in a draw.
      mallet(synth, 880, 1.45);
      mallet(synth, 784, 1.65);
      mallet(synth, 659, 1.85);
      chord(synth, [196, 247, 294, 392], 1.5, 0.8, 0.1);
      mallet(synth, 1047, 2.2, 1.8, 0.28);
      chord(synth, [131, 262, 330, 392, 523], 2.2, 2.2, 0.11);
      return;
    case "flip":
      noise(0.07, { filter: "bandpass", frequency: 2600, to: 1500, attack: 0.02 });
      noise(0.09, { filter: "bandpass", frequency: 1400, to: 800, gain: 0.3, delay: 0.06 });
      return;
    case "vote":
      tone(190, 0.18, { to: 130, gain: 0.6, attack: 0.003 });
      noise(0.04, { frequency: 1200, attack: 0.002 });
      return;
    case "night":
      // The counterpart of the day: the same instruments, a darker chord and notes going down.
      chord(synth, [220, 262, 330], 0, 2.8, 0.09, 0.5);
      mallet(synth, 659, 0.1);
      mallet(synth, 523, 0.4);
      mallet(synth, 440, 0.75, 1.6);
      // Crickets: short chirps of three pulses.
      for (let call = 0; call < 5; call += 1) {
        for (let pulse = 0; pulse < 3; pulse += 1) {
          const delay = 1.3 + call * 0.42 + pulse * 0.045;
          tone(4300, 0.03, { gain: 0.05, delay, attack: 0.006 });
        }
      }
      return;
    case "day":
      chord(synth, [262, 330, 392], 0, 2.4, 0.09, 0.5);
      mallet(synth, 523, 0.1);
      mallet(synth, 659, 0.35);
      mallet(synth, 784, 0.6, 1.2);
      // Birds.
      for (const [delay, frequency] of [
        [0.9, 2600],
        [1.02, 3000],
        [1.14, 2700],
        [1.6, 3300],
        [1.68, 2900],
      ] as const) {
        tone(frequency, 0.08, { to: frequency * 1.25, gain: 0.07, delay, attack: 0.02 });
      }
      return;
    // The start of a game turned around: from the bright note to the dark one.
    case "close":
      mallet(synth, 784, 0, 0.5);
      mallet(synth, 523, 0.08);
      return;
    case "open":
      mallet(synth, 523, 0, 0.5);
      mallet(synth, 784, 0.08);
      return;
  }
}

/**
 * Sound over the Web Audio API and vibration of the browser. The audio context is made with the first sound or touch,
 * because browsers only let a page be heard after the user has acted.
 */
export function createWebAudioFeedback(target: Window & typeof globalThis): FeedbackPlayer {
  let stage: Stage | undefined;
  let volume = 1;
  let tock = false;
  const canVibrate = typeof target.navigator.vibrate === "function";

  function ready(): Stage | undefined {
    if (typeof target.AudioContext !== "function") return undefined;
    try {
      stage ??= createStage(new target.AudioContext(), volume, (url) => target.fetch(url));
      const { context } = stage;
      if (context.state !== "running") void context.resume().catch(() => undefined);
      return stage;
    } catch {
      return undefined;
    }
  }

  const background = createAmbiencePlayer(target, ready);
  let scene: Ambience | null = null;

  // Safari only starts the audio inside a touch or a key press, so a sound from a timer needs this before.
  const unlock = () => {
    if (volume > 0) background.unlock();
    if (volume > 0) ready();
  };
  target.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  target.addEventListener("keydown", unlock, { capture: true });

  // The repeating sound: it fades in and out, and its end runs into its start without a gap.
  let looping: LoopSound | null = null;
  let endLoop: (() => void) | undefined;
  /** Plays piece after piece, never the same twice in a row, each a little higher or lower; returns how to stop. */
  function scatter(
    context: AudioContext,
    buffer: AudioBuffer,
    pieces: NonNullable<Loop["pieces"]>,
    out: AudioNode,
  ): () => void {
    let last = -1;
    let timer: number | undefined;
    const next = () => {
      let index = Math.floor(Math.random() * (last < 0 ? pieces.length : pieces.length - 1));
      if (last >= 0 && index >= last) index += 1;
      last = index;
      const [from, to] = pieces[index]!;
      const rate = 0.93 + Math.random() * 0.14;
      const length = (to - from) / rate;
      const now = context.currentTime;
      const edge = context.createGain();
      edge.gain.setValueAtTime(0, now);
      edge.gain.linearRampToValueAtTime(1, now + 0.05);
      edge.gain.setValueAtTime(1, now + length - 0.08);
      edge.gain.linearRampToValueAtTime(0, now + length);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      source.connect(edge).connect(out);
      source.start(now, from, to - from);
      // Mostly a few seconds, now and then a long one: somebody who thinks for long must not rattle all the time.
      const pause = 1.5 + Math.random() ** 2 * 5.5;
      timer = target.setTimeout(next, (length + pause) * 1000);
    };
    next();
    return () => target.clearTimeout(timer);
  }

  function startLoop(audio: Stage, name: LoopSound): void {
    const {
      url,
      level,
      pieces,
      endSeconds = leaveSeconds,
      starts,
      after = 0,
      fadeSeconds = loopFadeSeconds,
    } = loops[name][Math.floor(Math.random() * loops[name].length)]!;
    let stopped = false;
    let end: (() => void) | undefined;
    endLoop = () => {
      stopped = true;
      end?.();
    };
    void audio.samples.get(url)!.then((buffer) => {
      if (stopped || !buffer) return;
      const { context } = audio;
      const gain = context.createGain();
      const begin = context.currentTime + after;
      gain.gain.setValueAtTime(0, begin);
      gain.gain.linearRampToValueAtTime(level, begin + fadeSeconds);
      gain.connect(audio.master);
      let silence: (when: number) => void;
      if (pieces) {
        silence = scatter(context, buffer, pieces, gain);
      } else {
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start(begin, starts?.[Math.floor(Math.random() * starts.length)] ?? 0);
        silence = (when) => source.stop(when);
      }
      end = () => {
        const now = context.currentTime;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(gain.gain.value, now);
        gain.gain.linearRampToValueAtTime(0, now + endSeconds);
        silence(now + endSeconds);
      };
    });
  }

  const sounding = new Set<Sounding>();

  return {
    canVibrate,
    loop(next) {
      // The cauldron and the magic stand in front of the night; the keys sound only now and then and leave it as it is.
      background.soften(next === "brew" || next === "magic");
      if (next === looping) return;
      endLoop?.();
      endLoop = undefined;
      looping = null;
      const audio = next ? ready() : undefined;
      if (!next || !audio) return;
      looping = next;
      startLoop(audio, next);
    },
    play(cue, delaySeconds = 0) {
      if (volume <= 0) return;
      const audio = ready();
      if (!audio) return;
      if (isRecorded(cue)) {
        playRecording(audio, cue, delaySeconds, sounding);
        return;
      }
      if (cue === "tick") tock = !tock;
      sound(createSynth(audio, levels[cue], delaySeconds), cue, tock);
    },
    fadeOut(cues) {
      if (!stage) return;
      const now = stage.context.currentTime;
      for (const sound of sounding) {
        if (!cues.includes(sound.cue)) continue;
        sound.ended = true;
        sound.output.gain.setValueAtTime(sound.output.gain.value, now);
        sound.output.gain.linearRampToValueAtTime(0, now + leaveSeconds);
        for (const source of sound.sources) source.stop(now + leaveSeconds);
        sounding.delete(sound);
      }
    },
    ambience(next) {
      scene = next;
      // While muted it is not even started; it comes with the sound.
      background.play(volume > 0 ? scene : null);
    },
    setVolume(next) {
      volume = Math.min(1, Math.max(0, next));
      if (stage) stage.master.gain.value = volume;
      if (scene) background.play(volume > 0 ? scene : null);
    },
    vibrate(pattern) {
      if (canVibrate) target.navigator.vibrate([...pattern]);
    },
  };
}
