import { toast } from "sonner";
import { OAUTH_STATE_COOKIE, encodeOAuthState } from "@shared/const";

// Shown when the deployment has no OAuth settings, so the login button has
// nowhere to send the visitor.
export const LOGIN_UNAVAILABLE_MESSAGE =
  "تسجيل الدخول غير متاح حاليًا. الإعداد لم يكتمل بعد، وسنفتحه قريبًا.";

export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Start the Manus OAuth login. Call this from an event handler or effect at the
// moment you want to navigate, e.g. `onClick={() => startLogin()}`.
//
// It has SIDE EFFECTS — it mints a one-time nonce, writes the __Host- state
// cookie, and navigates immediately — so the cookie nonce always matches the
// `state` it sends. Do NOT call it during render (no `href={startLogin()}` /
// `loginUrl={...}`): each call overwrites the cookie, so a stray render-phase
// call would desync it from an in-flight login and the callback would reject it
// with "invalid oauth state". It returns void by design, so there is no URL to
// stash across renders.
export const startLogin = () => {
  const oauthPortalUrl = import.meta.env.VITE_OAUTH_PORTAL_URL;
  const appId = import.meta.env.VITE_APP_ID;
  if (!oauthPortalUrl || !appId) {
    // The loopback owner login is a development convenience, and the server
    // rightly answers 404 for it anywhere else. Sending a visitor there in
    // production dropped them on raw JSON with no way back, so say what is
    // actually wrong instead.
    if (import.meta.env.PROD) {
      toast.error(LOGIN_UNAVAILABLE_MESSAGE);
      return;
    }
    const path = window.location.pathname || "/today";
    const next = path.startsWith("/api") ? "/today" : path;
    window.location.href = `/api/dev/owner-login?next=${encodeURIComponent(next)}`;
    return;
  }
  const redirectUri = `${window.location.origin}/api/oauth/callback`;

  const nonce = crypto.randomUUID();
  document.cookie = `${OAUTH_STATE_COOKIE}=${nonce}; Path=/; Max-Age=600; SameSite=None; Secure`;
  const state = encodeOAuthState({ redirectUri, nonce });

  const url = new URL(`${oauthPortalUrl}/app-auth`);
  url.searchParams.set("appId", appId);
  url.searchParams.set("redirectUri", redirectUri);
  url.searchParams.set("state", state);
  url.searchParams.set("type", "signIn");

  window.location.href = url.toString();
};
