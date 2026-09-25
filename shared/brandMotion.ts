/** Boot splash timing. One source, read by App.tsx and by the CSS durations. */

/** The reveal finishes. */
export const BOOT_ENTER_MS = 600;
/** The fade out begins. */
export const BOOT_HOLD_MS = 1_400;
/** The splash unmounts and the app is interactive. */
export const BOOT_READY_MS = 2_000;
export const BOOT_FADE_MS = BOOT_READY_MS - BOOT_HOLD_MS;
/** Matches BOOT_READY_MS so the fragments finish assembling before the fade. */
export const LOGO_CYCLE_MS = 2_000;

/** Skips the splash for the rest of the tab session. */
export const SPLASH_SESSION_KEY = "ajzakhana_splash_shown";
