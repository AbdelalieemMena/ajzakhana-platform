// The owner account. Single-identity paths use this one: the CMS password login
// issues its token for this address, and the loopback owner login signs in as it.
export const ROOT_ADMIN_EMAIL = "abmena333@gmail.com";

// Everyone who is a super admin by email alone, without needing a stored role.
// Each of these reaches /admin and /studio, is promoted to the admin role on
// sign-in, and cannot be demoted from the users screen.
export const ROOT_ADMIN_EMAILS: readonly string[] = [
  ROOT_ADMIN_EMAIL,
  "mennaabdelmohsen3684@gmail.com",
];

export function normalizeEmail(email?: string | null) {
  return email?.trim().toLowerCase() ?? "";
}

export function isRootAdminEmail(email?: string | null) {
  const normalized = normalizeEmail(email);
  if (!normalized) return false;
  return ROOT_ADMIN_EMAILS.includes(normalized);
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
