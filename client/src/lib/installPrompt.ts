export const INSTALL_DISMISS_KEY = "ajzakhana-install-dismissed-at";
export const INSTALL_DISMISS_TTL = 1000 * 60 * 60 * 24 * 14;

export function isRecentlyDismissed(rawValue: string | null, now = Date.now()) {
  if (!rawValue) return false;
  const timestamp = Number(rawValue);
  return Number.isFinite(timestamp) && now - timestamp < INSTALL_DISMISS_TTL;
}

export function shouldOfferInstall({
  mobile,
  standalone,
  dismissedAt,
  desktopPromptReady = false,
  now = Date.now(),
}: {
  mobile: boolean;
  standalone: boolean;
  dismissedAt: string | null;
  desktopPromptReady?: boolean;
  now?: number;
}) {
  if (standalone || isRecentlyDismissed(dismissedAt, now)) return false;
  return mobile || desktopPromptReady;
}
