// The super-admin roster is configuration, not code. It lives in the
// ROOT_ADMIN_EMAILS environment variable so the addresses stay out of this
// public repository and out of the client bundle:
//
//   ROOT_ADMIN_EMAILS="owner@example.com,partner@example.com"
//
// The first entry is the owner. Two paths need one identity rather than a list
// and use it: the studio password login, and the loopback owner login.

export function normalizeEmail(email?: string | null) {
  return email?.trim().toLowerCase() ?? "";
}

function rawRoster(): string {
  // There is no process.env in a browser. That is not a misconfiguration: the
  // client decides operator access from the role the server already stored, so
  // an empty roster on that side is the correct answer.
  if (typeof process === "undefined") return "";
  const env = process.env as Record<string, string | undefined> | undefined;
  return env?.ROOT_ADMIN_EMAILS ?? "";
}

// Read on each call rather than once at import, so the value does not depend on
// this module being evaluated after dotenv has run.
export function rootAdminEmails(): readonly string[] {
  return rawRoster().split(",").map(normalizeEmail).filter(Boolean);
}

// The owner address, or "" when no roster is configured. Callers that compare a
// user-supplied email against it must reject the empty case first, otherwise a
// blank submission would match.
export function ownerAdminEmail(): string {
  return rootAdminEmails()[0] ?? "";
}

export function isRootAdminEmail(email?: string | null) {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  return rootAdminEmails().includes(normalized);
}

export function isRootAdmin(user?: { email?: string | null } | null) {
  return isRootAdminEmail(user?.email);
}

export function canAccessAdmin(
  user?: { role?: string | null; email?: string | null } | null
) {
  return user?.role === "admin" || isRootAdmin(user);
}

export function resolvePersistedRole(input: {
  requestedRole?: "user" | "admin";
  email?: string | null;
  openId?: string | null;
  ownerOpenId?: string | null;
}): "user" | "admin" {
  if (
    isRootAdminEmail(input.email) ||
    (Boolean(input.ownerOpenId) && input.openId === input.ownerOpenId)
  ) {
    return "admin";
  }
  return input.requestedRole ?? "user";
}
