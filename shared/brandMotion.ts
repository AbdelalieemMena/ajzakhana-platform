/** Boot splash timing. One source, read by App.tsx and by the CSS durations.
 *
 * Three seconds, not the five it held before: 0.8s for the logo to assemble
 * and the lines to stagger in, 1.4s holding, 0.8s fading out. Five seconds is
 * a long time to look at a logo on every hard refresh, and the splash now
 * shows once per tab session rather than on every load, so the seconds it does
 * take are the first impression rather than a toll.
 */
export const BOOT_ENTER_MS = 800;
/** When the exit begins. */
export const BOOT_HOLD_MS = 2_200;
/** When the splash unmounts. */
export const BOOT_READY_MS = 3_000;
export const BOOT_FADE_MS = BOOT_READY_MS - BOOT_HOLD_MS;
/** Matches BOOT_READY_MS so the fragments finish assembling before the fade. */
export const LOGO_CYCLE_MS = 3_000;

/** Skips the splash for the rest of the tab session. */
export const SPLASH_SESSION_KEY = "ajzakhana_splash_shown";
