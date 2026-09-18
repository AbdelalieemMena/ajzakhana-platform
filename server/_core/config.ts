// One place that answers "is this deployment actually configured?".
//
// Every outage this project has had in production came from a setting that was
// missing rather than from code: the server booted happily, reported itself
// healthy, and then failed one request at a time in a way that looked like a
// bug. The dev entry point (server/_core/index.ts) refused to start without
// JWT_SECRET, but the Vercel entry (server.ts) calls createApp() directly and
// never ran that check, so production got the weaker path.
//
// Both entries now read this module, and /api/health reports it, so a missing
// variable shows up once and by name instead of as a mystery.
import { ENV } from "./env.js";

export type ConfigProblem = { key: string; why: string };

// Settings the app cannot serve a signed-in user without.
export function missingProductionConfig(): ConfigProblem[] {
  if (!ENV.isProduction) return [];
  const problems: ConfigProblem[] = [];
  if (!ENV.cookieSecret.trim()) {
    problems.push({ key: "JWT_SECRET", why: "لا يمكن توقيع جلسات الدخول بدونه" });
  }
  if (!ENV.databaseUrl.trim()) {
    problems.push({ key: "DATABASE_URL", why: "لا قاعدة بيانات: لا باقات ولا غرف ولا طلبات" });
  }
  if (!ENV.oAuthServerUrl.trim()) {
    problems.push({ key: "OAUTH_SERVER_URL", why: "لا يمكن إتمام تسجيل الدخول" });
  }
  if (!ENV.appId.trim()) {
    problems.push({ key: "VITE_APP_ID", why: "لا يمكن بدء تسجيل الدخول (يُحقن وقت البناء)" });
  }
  return problems;
}

// Not fatal on its own: without it nobody is promoted to operator by email, but
// admin roles already stored in the database keep working.
export function missingOperatorConfig(): ConfigProblem[] {
  if (!ENV.isProduction) return [];
  if (process.env.ROOT_ADMIN_EMAILS?.trim()) return [];
  return [
    { key: "ROOT_ADMIN_EMAILS", why: "لن يُرقَّى أي مشغّل جديد بالبريد" },
  ];
}

export function describeConfigProblems(problems: ConfigProblem[]) {
  return problems.map(problem => `${problem.key} (${problem.why})`).join("، ");
}

// Called once from createApp(). Logging rather than throwing is deliberate: a
// misconfigured deployment should still serve the public pages and say what is
// wrong, not return 500 for the whole site.
export function reportConfigProblemsAtBoot() {
  const required = missingProductionConfig();
  if (required.length) {
    console.error(
      `[Config] Missing required production settings: ${describeConfigProblems(required)}. ` +
        `Set them in the hosting environment, then redeploy. VITE_* values are baked in at build time.`
    );
  }
  for (const problem of missingOperatorConfig()) {
    console.warn(`[Config] ${problem.key} is not set: ${problem.why}.`);
  }
  return required;
}
