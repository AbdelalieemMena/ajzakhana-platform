// Local Adhan notification preferences, synthesized gentle chime (Web Audio
// API, zero paid services), optional free Adhan MP3 playback with clean stop +
// fallback, and browser Notification API helpers.

export type AdhanSoundMode = "adhan" | "chime" | "silent";

export type AdhanPreferences = {
  enabled: boolean;
  preReminder: boolean;
  soundMode: AdhanSoundMode;
  volume: number; // 0..100
};

export const ADHAN_PREFS_KEY = "ajzakhana-adhan-prefs-v1";
export const ADHAN_FIRED_PREFIX = "ajzakhana-adhan-fired-v1:";
export const ADHAN_PREFS_EVENT = "ajzakhana-adhan-prefs-changed";

// Verified HTTPS MP3 (200 audio/mpeg). Always falls back cleanly to the local
// Web Audio chime if offline, blocked by autoplay policy, or unavailable.
export const ADHAN_AUDIO_URL = "https://www.islamcan.com/audio/adhan/azan1.mp3";

export const DEFAULT_ADHAN_PREFS: AdhanPreferences = {
  enabled: false,
  preReminder: true,
  soundMode: "adhan",
  volume: 75,
};

let activeAudioEl: HTMLAudioElement | null = null;
let sharedChimeCtx: AudioContext | null = null;

export function readAdhanPreferences(): AdhanPreferences {
  if (typeof window === "undefined") return { ...DEFAULT_ADHAN_PREFS };
  try {
    const raw = window.localStorage.getItem(ADHAN_PREFS_KEY);
    if (!raw) return { ...DEFAULT_ADHAN_PREFS };
    const parsed = JSON.parse(raw) as Partial<AdhanPreferences>;
    const soundMode: AdhanSoundMode =
      parsed.soundMode === "adhan" || parsed.soundMode === "chime" || parsed.soundMode === "silent"
        ? parsed.soundMode
        : DEFAULT_ADHAN_PREFS.soundMode;
    const volume =
      typeof parsed.volume === "number" && Number.isFinite(parsed.volume)
        ? Math.max(0, Math.min(100, Math.round(parsed.volume)))
        : DEFAULT_ADHAN_PREFS.volume;
    return {
      enabled: Boolean(parsed.enabled),
      preReminder: parsed.preReminder !== false,
      soundMode,
      volume,
    };
  } catch {
    return { ...DEFAULT_ADHAN_PREFS };
  }
}

export function writeAdhanPreferences(next: AdhanPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ADHAN_PREFS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent<AdhanPreferences>(ADHAN_PREFS_EVENT, { detail: next }));
  } catch {
    /* storage may be unavailable */
  }
}

export function readFiredAdhanIds(dateKey: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(`${ADHAN_FIRED_PREFIX}${dateKey}`);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((entry): entry is string => typeof entry === "string"));
  } catch {
    return new Set();
  }
}

export function markAdhanFired(dateKey: string, id: string): void {
  if (typeof window === "undefined") return;
  try {
    const fired = readFiredAdhanIds(dateKey);
    fired.add(id);
    window.localStorage.setItem(`${ADHAN_FIRED_PREFIX}${dateKey}`, JSON.stringify(Array.from(fired)));
  } catch {
    /* storage may be unavailable */
  }
}

export function stopAdhanAudio(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      /* ignore stop errors */
    }
    activeAudioEl = null;
  }
}

function getChimeContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedChimeCtx) {
    try {
      sharedChimeCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedChimeCtx.state === "suspended") {
    void sharedChimeCtx.resume().catch(() => undefined);
  }
  return sharedChimeCtx;
}

/**
 * Calm, reverent multi-note Web Audio chime inspired by a peaceful call pause.
 * Always works offline without external assets.
 */
export function playAdhanChime(volumePercent = 75): boolean {
  const ctx = getChimeContext();
  if (!ctx) return false;
  try {
    const gainScale = (Math.max(0, Math.min(100, volumePercent)) / 100) * 0.14;
    if (gainScale <= 0) return false;
    const now = ctx.currentTime;
    // Hijaz-flavored calm ascending phrase (D4, F#4, G4, A4, F#4, D4)
    const notes: ReadonlyArray<readonly [number, number, number]> = [
      [293.66, 0.0, 0.65],
      [369.99, 0.55, 0.55],
      [392.0, 1.05, 0.6],
      [440.0, 1.6, 0.95],
      [369.99, 2.55, 0.55],
      [293.66, 3.1, 1.15],
    ];
    for (const [freq, offset, duration] of notes) {
      const start = now + offset;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(gainScale, start + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      overGain.gain.setValueAtTime(0.0001, start);
      overGain.gain.linearRampToValueAtTime(gainScale * 0.16, start + 0.05);
      overGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.8);

      osc.connect(gain);
      overtone.connect(overGain);
      gain.connect(ctx.destination);
      overGain.connect(ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + duration + 0.05);
      overtone.stop(start + duration * 0.85);
    }
    return true;
  } catch {
    return false;
  }
}

export async function playAdhanSound(
  mode: AdhanSoundMode,
  volumePercent = 75
): Promise<"adhan" | "chime" | "blocked" | "silent"> {
  stopAdhanAudio();
  if (mode === "silent" || volumePercent <= 0) return "silent";
  if (mode === "chime") {
    return playAdhanChime(volumePercent) ? "chime" : "blocked";
  }

  try {
    const audio = new Audio(ADHAN_AUDIO_URL);
    audio.volume = Math.max(0, Math.min(1, volumePercent / 100));
    audio.preload = "auto";
    activeAudioEl = audio;
    audio.addEventListener("ended", () => {
      if (activeAudioEl === audio) activeAudioEl = null;
    });
    audio.addEventListener("error", () => {
      if (activeAudioEl === audio) activeAudioEl = null;
    });
    await audio.play();
    return "adhan";
  } catch {
    // Fallback to gentle offline chime when MP3 stream fails or is blocked.
    if (activeAudioEl) {
      activeAudioEl = null;
    }
    return playAdhanChime(volumePercent) ? "chime" : "blocked";
  }
}

export function getBrowserNotificationPermission(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || typeof window.Notification === "undefined") {
    return "unsupported";
  }
  return window.Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || typeof window.Notification === "undefined") {
    return "unsupported";
  }
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export function showAdhanBrowserNotification(title: string, body: string): boolean {
  if (typeof window === "undefined" || typeof window.Notification === "undefined") return false;
  if (window.Notification.permission !== "granted") return false;
  try {
    const notification = new window.Notification(title, {
      body,
      icon: "/logos/app-icon-192.png",
      badge: "/logos/app-icon-192.png",
      dir: "rtl",
      lang: "ar",
      tag: `ajzakhana-prayer-${title}`,
      requireInteraction: false,
    });
    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        /* ignore */
      }
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
