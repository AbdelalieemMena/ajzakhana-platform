// The e2e suites need a real database. They used to ask only whether
// DATABASE_URL was set, so a URL for the wrong engine — a leftover MySQL one,
// say — made them run and fail with driver errors that look like product bugs.
// The question is whether a Postgres database is available, so ask that.
export function hasPostgresDatabase(url = process.env.DATABASE_URL) {
  const value = url?.trim() ?? "";
  if (!value) return false;
  return value.startsWith("postgres://") || value.startsWith("postgresql://");
}
