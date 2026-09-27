// What an error may say to the client.
//
// A Postgres error carries the failing SQL, the constraint and table names, and
// sometimes the parameters — drizzle wraps it as "Failed query: … params: …".
// None of that is for a student's toast. Deliberate messages, which in this
// codebase are the Arabic ones, are kept; anything else from an unexpected
// failure is replaced in production by the same line the express error handler
// already uses.

export const GENERIC_ERROR_MESSAGE = "تعذر تنفيذ الطلب الآن.";

const SQLSTATE = /^[0-9A-Z]{5}$/;
const DATABASE_ERROR_NAMES = new Set(["DrizzleQueryError", "NeonDbError", "DatabaseError"]);
const ARABIC = /[؀-ۿ]/;

/** True for a driver or query error anywhere along the cause chain. */
export function isDatabaseError(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth++) {
    const candidate = current as { code?: unknown; name?: unknown; cause?: unknown };
    if (typeof candidate.code === "string" && SQLSTATE.test(candidate.code)) return true;
    if (typeof candidate.name === "string" && DATABASE_ERROR_NAMES.has(candidate.name)) return true;
    current = candidate.cause;
  }
  return false;
}

/**
 * The message an unexpected (non-TRPCError) failure may show. Database errors
 * never pass; otherwise Arabic copy written for the user passes and internal
 * English messages do not.
 */
export function isUserFacingMessage(error: unknown, message: string) {
  if (isDatabaseError(error)) return false;
  return ARABIC.test(message);
}
