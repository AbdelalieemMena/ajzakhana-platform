export function isOperatorPath(path: string) {
  const clean = path.split("?")[0] || "/";
  return clean === "/admin" || clean.startsWith("/admin/") || clean === "/studio" || clean.startsWith("/studio/");
}
