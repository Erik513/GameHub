import rifleShotUrl from "../assets/sounds/effect-rifle-shot.mp3";
import wolfHowlUrl from "../assets/sounds/effect-wolf-howl.mp3";
import type { Ambience, FeedbackPlayer, SoundCue } from "../business/shared/feedback";
import { createAmbiencePlayer } from "./webAudioAmbience";

/** The cues that are recordings (cut and levelled in the file, see THIRD_PARTY_NOTICES.md); all others are calculated. */
const recordings = { howl: wolfHowlUrl, shot: rifleShotUrl };
type RecordedCue = keyof typeof recordings;
/** Brings the recordings to the loudness of the calculated cues. */
const recordingLevels: Record<RecordedCue, number> = { howl: 0.47, shot: 1.19 };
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
  /** The decoded recordings; undefined when one could not be loaded. */
  readonly samples: Readonly<Record<RecordedCue, Promise<AudioBuffer | undefined>>>;
}

interface Synth {
  readonly tone: (frequency: number, length: number, options?: ToneOptions) => void;
  readonly noise: (length: number, options?: NoiseOptions) => void;
}

/**
 * Makes every cue evenly loud; calibrated by measuring the rendered sounds (ear weighted, loudest fifth of a second).
 * The explosion stays the loudest and the swipe of the cards stays quiet on purpose.
 */
const levels: Record<CalculatedCue, number> = {
  buzz: 0.4,
  correct: 0.32,
  day: 0.25,
  death: 0.2,
  explosion: 0.37,
  flip: 0.93,
  fuse: 0.91,
  night: 0.25,
  open: 0.34,
  pass: 2.46,
  skip: 1.01,
  swipe: 1.5,
  tick: 3.54,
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
  const samples = { howl: decode(recordings.howl), shot: decode(recordings.shot) };
  return { context, master, room, noise, samples };
}

/** Plays a recording at its time, or as soon as it is loaded. */
function playRecording(stage: Stage, cue: RecordedCue, delaySeconds: number): void {
  const { context } = stage;
  const at = context.currentTime + delaySeconds;
  void stage.samples[cue].then((buffer) => {
    if (!buffer) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const level = context.createGain();
    level.gain.value = recordingLevels[cue];
    source.connect(level).connect(stage.master);
    source.start(Math.max(at, context.currentTime));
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
    case "death":
      // A deep church bell: its partial tones, the high ones fade first.
      for (const [ratio, gain, length] of [
        [0.5, 0.25, 3.2],
        [1, 0.3, 2.8],
        [1.19, 0.2, 2],
        [1.5, 0.12, 1.6],
        [2, 0.14, 1.3],
        [2.67, 0.07, 0.8],
        [4.07, 0.04, 0.4],
      ] as const) {
        tone(220 * ratio, length, { gain, attack: 0.006 });
      }
      noise(0.03, { filter: "bandpass", frequency: 1500, gain: 0.2, attack: 0.002 });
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

  return {
    canVibrate,
    play(cue, delaySeconds = 0) {
      if (volume <= 0) return;
      const audio = ready();
      if (!audio) return;
      if (isRecorded(cue)) {
        playRecording(audio, cue, delaySeconds);
        return;
      }
      if (cue === "tick") tock = !tock;
      sound(createSynth(audio, levels[cue], delaySeconds), cue, tock);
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
