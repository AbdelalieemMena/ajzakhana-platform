// Gentle synthesized sound effects for the interactive onboarding tour.
// Zero external audio files or paid services (Web Audio API only), gracefully
// no-ops in SSR or when the browser blocks autoplay until user interaction.

let sharedAudioCtx: AudioContext | null = null;

// Warm C-major pentatonic frequencies for pleasant ascending step chimes.
const STEP_NOTES = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => undefined);
  }
  return sharedAudioCtx;
}

function normalizedGain(volumePercent = 70, peak = 0.08): number {
  const clamped = Math.max(0, Math.min(100, volumePercent));
  return (clamped / 100) * peak;
}

export function playTourStepSound(stepIndex: number, volumePercent = 70) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const baseFreq = STEP_NOTES[stepIndex % STEP_NOTES.length];
    const gain = ctx.createGain();
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(baseFreq * 0.94, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.06);

    const overtone = ctx.createOscillator();
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(baseFreq * 2, now);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(normalizedGain(volumePercent, 0.018), now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(normalizedGain(volumePercent, 0.075), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(ctx.destination);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.3);
    overtone.stop(now + 0.18);
  } catch {
    /* ignore audio errors */
  }
}

export function playTourLineTick(volumePercent = 70) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.035);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(normalizedGain(volumePercent, 0.025), now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch {
    /* ignore audio errors */
  }
}

export function playTourFinishSound(volumePercent = 70) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99];
    chord.forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(normalizedGain(volumePercent, 0.065), start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  } catch {
    /* ignore audio errors */
  }
}
