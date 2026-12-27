// Zero-dependency ambient focus sound generator using the Web Audio API.
// Respects NFR-CST-01 (zero paid services, zero heavy audio files).

export type AmbientPreset = "off" | "rain" | "brown" | "breeze";

export const AMBIENT_OPTIONS: ReadonlyArray<{ id: AmbientPreset; label: string; icon: string }> = [
  { id: "off", label: "بدون خلفية", icon: "🔇" },
  { id: "rain", label: "مطر هادئ", icon: "🌧" },
  { id: "brown", label: "ضوضاء دافئة", icon: "🎧" },
  { id: "breeze", label: "نسيم هادئ", icon: "🍃" },
];

export type AmbientController = {
  start: (preset: AmbientPreset, volumePercent: number) => void;
  setVolume: (volumePercent: number) => void;
  stop: () => void;
};

function createNoiseBuffer(ctx: AudioContext, seconds: number, kind: "pink" | "brown"): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  if (kind === "brown") {
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = Math.max(-1, Math.min(1, last * 3.2));
    }
    return buffer;
  }

  // Voss-style soft pink noise filter
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
    b6 = white * 0.115926;
  }
  return buffer;
}

export function createAmbientController(): AmbientController {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let nodes: AudioNode[] = [];
  let sources: Array<AudioBufferSourceNode | OscillatorNode> = [];

  const cleanupNodes = () => {
    for (const src of sources) {
      try { src.stop(); } catch { /* already stopped */ }
    }
    for (const node of nodes) {
      try { node.disconnect(); } catch { /* ignore */ }
    }
    sources = [];
    nodes = [];
  };

  const stop = () => {
    cleanupNodes();
    if (ctx && ctx.state === "running") {
      void ctx.suspend().catch(() => undefined);
    }
  };

  const setVolume = (volumePercent: number) => {
    if (!ctx || !masterGain) return;
    const target = Math.max(0, Math.min(100, volumePercent)) / 100 * 0.35;
    masterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
  };

  const start = (preset: AmbientPreset, volumePercent: number) => {
    if (typeof window === "undefined") return;
    if (preset === "off") {
      stop();
      return;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    if (!ctx) {
      ctx = new Ctor();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.0001;
      masterGain.connect(ctx.destination);
    }
    cleanupNodes();
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => undefined);
    }

    const buffer = createNoiseBuffer(ctx, 4, preset === "brown" ? "brown" : "pink");
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    if (preset === "rain") {
      filter.type = "bandpass";
      filter.frequency.value = 1150;
      filter.Q.value = 0.55;
      src.connect(filter);
      filter.connect(masterGain!);
      nodes.push(src, filter);
      sources.push(src);
    } else if (preset === "brown") {
      filter.type = "lowpass";
      filter.frequency.value = 420;
      src.connect(filter);
      filter.connect(masterGain!);
      nodes.push(src, filter);
      sources.push(src);
    } else {
      // breeze: slow LFO sweeping filter frequency
      filter.type = "bandpass";
      filter.frequency.value = 600;
      filter.Q.value = 1.2;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      src.connect(filter);
      filter.connect(masterGain!);
      lfo.start();
      nodes.push(src, filter, lfo, lfoGain);
      sources.push(src, lfo);
    }

    src.start();
    setVolume(volumePercent);
  };

  return { start, setVolume, stop };
}
