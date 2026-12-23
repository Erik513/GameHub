import type { FeedbackPlayer, SoundCue } from "../business/shared/feedback";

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

interface Synth {
  readonly tone: (frequency: number, length: number, options?: ToneOptions) => void;
  readonly noise: (length: number, options?: NoiseOptions) => void;
}

function createSynth(context: AudioContext, output: AudioNode, offset: number): Synth {
  let noiseBuffer: AudioBuffer | undefined;

  function envelope(at: number, gain: number, length: number, attack = 0.005): GainNode {
    const node = context.createGain();
    node.gain.setValueAtTime(0.0001, at);
    node.gain.exponentialRampToValueAtTime(gain, at + attack);
    node.gain.exponentialRampToValueAtTime(0.0001, at + length);
    node.connect(output);
    return node;
  }

  function whiteNoise(): AudioBuffer {
    if (!noiseBuffer) {
      noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  return {
    tone(frequency, length, { type = "sine", gain = 0.3, delay = 0, to, attack } = {}) {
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
      { filter = "lowpass", frequency = 1000, gain = 0.4, delay = 0, to, attack } = {},
    ) {
      const at = context.currentTime + offset + delay;
      const source = context.createBufferSource();
      source.buffer = whiteNoise();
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

/** Notes one after the other; with a step of 0 they sound as a chord. */
function notes(
  synth: Synth,
  frequencies: readonly number[],
  step: number,
  options: ToneOptions,
  length = step * 2.2,
): void {
  frequencies.forEach((frequency, index) =>
    synth.tone(frequency, length, { ...options, delay: (options.delay ?? 0) + index * step }),
  );
}

/** How each cue sounds. Everything is calculated, so the app needs no sound files and works offline. */
function sound(synth: Synth, cue: SoundCue, tock: boolean): void {
  const { tone, noise } = synth;
  switch (cue) {
    case "tick":
      noise(0.035, { filter: "bandpass", frequency: tock ? 3200 : 2300, gain: 0.9 });
      tone(tock ? 1100 : 820, 0.05, { type: "square", gain: 0.12 });
      return;
    case "fuse":
      noise(0.6, { filter: "highpass", frequency: 2500, to: 6000, gain: 0.35, attack: 0.1 });
      return;
    case "pass":
      noise(0.18, { filter: "bandpass", frequency: 500, to: 2500, gain: 0.5, attack: 0.05 });
      return;
    case "explosion":
      noise(1.8, { frequency: 3500, to: 60, gain: 1.4 });
      tone(150, 1.3, { to: 30, gain: 1 });
      noise(0.12, { filter: "highpass", frequency: 1500, gain: 0.8 });
      noise(1.1, { filter: "bandpass", frequency: 700, to: 150, gain: 0.5, delay: 0.25 });
      return;
    case "correct":
      notes(synth, [660, 988], 0.08, { type: "triangle", gain: 0.35 });
      return;
    case "skip":
      tone(500, 0.18, { to: 300, type: "triangle", gain: 0.3 });
      return;
    case "buzz":
      tone(140, 0.4, { type: "sawtooth", gain: 0.3 });
      tone(147, 0.4, { type: "square", gain: 0.18 });
      return;
    case "warning":
      tone(880, 0.09, { type: "square", gain: 0.14 });
      return;
    case "timeUp":
      notes(synth, [784, 587, 392], 0.16, { type: "square", gain: 0.2 });
      return;
    case "turn":
      notes(synth, [392, 523, 659], 0.09, { gain: 0.3 });
      return;
    case "win":
      notes(synth, [523, 659, 784, 1047], 0.12, { type: "triangle", gain: 0.3 });
      notes(synth, [523, 659, 784], 0, { type: "triangle", gain: 0.2, delay: 0.55 }, 0.7);
      return;
    case "flip":
      noise(0.14, { filter: "bandpass", frequency: 1800, to: 700, gain: 0.45, attack: 0.04 });
      return;
    case "vote":
      tone(220, 0.25, { to: 180, gain: 0.5 });
      noise(0.08, { frequency: 900, gain: 0.5 });
      return;
    case "drums":
      for (let beat = 0; beat < 14; beat += 1) {
        noise(0.09, { frequency: 500, gain: 0.25 + beat * 0.04, delay: beat * 0.085 });
      }
      noise(0.9, { filter: "highpass", frequency: 4000, gain: 0.35, delay: 1.2 });
      return;
    case "night":
      tone(98, 2.6, { type: "triangle", gain: 0.3, attack: 0.8 });
      tone(147, 2.6, { gain: 0.18, attack: 1 });
      // The call of a wolf: up and slowly down again.
      tone(330, 1.5, { to: 494, gain: 0.14, delay: 0.5, attack: 0.3 });
      tone(494, 1, { to: 440, gain: 0.14, delay: 1.9, attack: 0.05 });
      return;
    case "day":
      notes(synth, [523, 659, 784, 1047], 0.22, { gain: 0.22 });
      // Birds.
      for (const delay of [0.9, 1.1, 1.45]) tone(2200, 0.1, { to: 3300, gain: 0.1, delay });
      return;
    case "death":
      tone(196, 1.8, { type: "triangle", gain: 0.45 });
      tone(233, 1.8, { gain: 0.2 });
      tone(98, 2.2, { gain: 0.4 });
      return;
    case "open":
      notes(synth, [440, 660], 0.06, { gain: 0.22 });
      return;
  }
}

/**
 * Sound over the Web Audio API and vibration of the browser. The audio context is made with the first sound or touch,
 * because browsers only let a page be heard after the user has acted.
 */
export function createWebAudioFeedback(target: Window & typeof globalThis): FeedbackPlayer {
  let context: AudioContext | undefined;
  let master: GainNode | undefined;
  let volume = 1;
  let tock = false;
  const canVibrate = typeof target.navigator.vibrate === "function";

  function ready(): { context: AudioContext; master: GainNode } | undefined {
    if (typeof target.AudioContext !== "function") return undefined;
    try {
      if (!context || !master) {
        context = new target.AudioContext();
        master = context.createGain();
        master.gain.value = volume;
        master.connect(context.createDynamicsCompressor()).connect(context.destination);
      }
      if (context.state !== "running") void context.resume().catch(() => undefined);
      return { context, master };
    } catch {
      return undefined;
    }
  }

  // Safari only starts the audio inside a touch or a key press, so a sound from a timer needs this before.
  const unlock = () => {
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
      if (cue === "tick") tock = !tock;
      sound(createSynth(audio.context, audio.master, delaySeconds), cue, tock);
    },
    setVolume(next) {
      volume = Math.min(1, Math.max(0, next));
      if (master) master.gain.value = volume;
    },
    vibrate(pattern) {
      if (canVibrate) target.navigator.vibrate([...pattern]);
    },
  };
}
