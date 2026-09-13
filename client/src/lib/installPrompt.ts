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
  now = Date.now(),
}: {
  mobile: boolean;
  standalone: boolean;
  dismissedAt: string | null;
  now?: number;
}) {
  return mobile && !standalone && !isRecentlyDismissed(dismissedAt, now);
}
