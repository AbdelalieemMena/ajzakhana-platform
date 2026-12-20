import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerAuthRoutes } from "../auth.js";
import { registerLocalOwnerLogin } from "./localOwnerLogin.js";
import { appRouter } from "../routers.js";
import { createContext } from "./context.js";
import { serveStatic, staticOptions } from "./static.js";
import { processScheduledReminder } from "../reminders.js";
import { registerTelegramRoutes } from "../telegram/routes.js";
import { registerParentViewRoutes } from "../parentView.routes.js";
import {
  createObservabilityMiddleware,
  registerHealthRoute,
} from "./observability.js";
import { registerCms } from "../cms/cms.bootstrap.js";
import { reportConfigProblemsAtBoot } from "./config.js";
import {
  rateLimitScope,
  readLimitEnv,
  SECURITY_HEADERS,
} from "../httpLimits.js";
import { consumePersistentRateLimit } from "../rateLimit.db.js";

// On Vercel every request reaches this function; nothing else serves the client
// build. So the function has to serve the assets itself, not just index.html.
function attachSpaFallback(app: express.Express) {
  const candidates = [
    path.resolve(process.cwd(), "public"),
    path.resolve(import.meta.dirname, "../../public"),
    path.resolve(process.cwd(), "dist", "public"),
    path.resolve(import.meta.dirname, "../..", "dist", "public"),
  ];
  const clientDir = candidates.find(candidate =>
    fs.existsSync(path.join(candidate, "index.html"))
  );
  if (clientDir) {
    app.use(express.static(clientDir, staticOptions));
  } else {
    console.error(
      `Could not find the client build in any of: ${candidates.join(", ")}`
    );
  }
  app.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    // A path with a file extension that express.static did not serve is a
    // missing asset, not a client route. Answering it with index.html hands the
    // browser HTML where it expects JavaScript, so the bundle never executes and
    // the page renders blank instead of showing an honest 404.
    if (path.extname(req.path)) {
      next();
      return;
    }
    if (!clientDir) {
      next();
      return;
    }
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(clientDir, "index.html"));
  });
}

export function createApp() {
  // Runs for every entry point, so the hosted path cannot be the one that
  // skips the check. See server/_core/config.ts for why this logs and does
  // not throw.
  reportConfigProblemsAtBoot();

  const app = express();
  const observability = createObservabilityMiddleware();
  app.use(observability.middleware);
  app.use((_req: Request, res: Response, next: NextFunction) => {
    for (const [header, value] of Object.entries(SECURITY_HEADERS)) {
      res.setHeader(header, value);
    }
    next();
  });
  registerHealthRoute(app);
  app.use(express.json({ limit: "2mb" }));
  app.use(async (req: Request, res: Response, next: NextFunction) => {
    const scope = rateLimitScope(req.originalUrl || req.url);
    if (!scope) {
      next();
      return;
    }
    const windowMs = readLimitEnv("RATE_LIMIT_WINDOW_MS", 10 * 60 * 1000);
    const max =
      scope === "auth"
        ? readLimitEnv("RATE_LIMIT_AUTH_MAX", 30)
        : readLimitEnv("RATE_LIMIT_CHECKOUT_MAX", 8);
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const key = `${scope}:${ip}`;
    const result = await consumePersistentRateLimit({
      key,
      now: Date.now(),
      windowMs,
      max,
    });
    if (!result.allowed) {
      res.setHeader("Retry-After", String(Math.ceil(result.retryAfterMs / 1000) || 1));
      res.status(429).json({
        code: "RATE_LIMITED",
        message: "بلغت حد المحاولات. انتظر قليلًا ثم أعد المحاولة.",
      });
      return;
    }
    next();
  });
  app.use(
    express.urlencoded({
      limit: "2mb",
      extended: true,
      parameterLimit: 100,
    })
  );
  registerCms(app);
  registerAuthRoutes(app);
  registerLocalOwnerLogin(app);
  app.get("/api/scheduled/reminders", processScheduledReminder);
  app.post("/api/scheduled/reminders", processScheduledReminder);
  // Webhook + the two Vercel Cron targets. No timer is started here:
  // this process does not outlive the request (see server.ts).
  registerTelegramRoutes(app);
  // Feature 9. Registered before the SPA fallback, which would otherwise
  // swallow /parent/* and serve the app shell to a parent with no session.
  registerParentViewRoutes(app);
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
      // Unexpected failures only: the client may be shown a generic line in
      // their place (see errorFormatter in ./trpc.ts), so the real one is kept
      // here.
      onError({ error, path }) {
        if (error.code === "INTERNAL_SERVER_ERROR") {
          console.error(`[trpc] ${path ?? "<unknown>"} failed`, error.cause ?? error);
        }
      },
    })
  );

  if (process.env.VERCEL) {
    attachSpaFallback(app);
  } else if (process.env.NODE_ENV !== "development") {
    serveStatic(app);
  }

  app.use(
    (error: unknown, _req: Request, res: Response, next: NextFunction) => {
      const status =
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        typeof error.status === "number"
          ? error.status
          : null;
      if (status === 413) {
        res.status(413).json({
          code: "PAYLOAD_TOO_LARGE",
          message: "حجم الطلب أكبر من الحد المسموح.",
        });
        return;
      }
      console.error("[app] unhandled error", error);
      if (res.headersSent) {
        next(error);
        return;
      }
      res.status(500).json({
        code: "INTERNAL_ERROR",
        message: "تعذر تنفيذ الطلب الآن.",
      });
    }
  );

  return app;
}
