export const ROOT_ADMIN_EMAIL = "abmena333@gmail.com";

export function normalizeEmail(email?: string | null) {
  return email?.trim().toLowerCase() ?? "";
}

export function isRootAdminEmail(email?: string | null) {
  return normalizeEmail(email) === ROOT_ADMIN_EMAIL;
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
