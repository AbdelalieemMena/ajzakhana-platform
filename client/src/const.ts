

export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Send the visitor to the sign-in page. Kept as a function because every call
// site already calls it from an event handler, and because sign-in used to be a
// redirect to an external provider rather than a route in this app.
export const startLogin = () => {
  const path = window.location.pathname || "/today";
  const next = path.startsWith("/api") || path === "/login" ? "" : path;
  window.location.href = next ? `/login?next=${encodeURIComponent(next)}` : "/login";
};
