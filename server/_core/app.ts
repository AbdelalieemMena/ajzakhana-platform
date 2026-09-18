import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth.js";
import { registerLocalOwnerLogin } from "./localOwnerLogin.js";
import { registerStorageProxy } from "./storageProxy.js";
import { appRouter } from "../routers.js";
import { createContext } from "./context.js";
import { serveStatic } from "./static.js";
import { processScheduledReminder } from "../reminders.js";
import {
  createObservabilityMiddleware,
  registerHealthRoute,
} from "./observability.js";
import { registerCms } from "../cms/cms.bootstrap.js";
import {
  consumeRateLimit,
  rateLimitScope,
  readLimitEnv,
  SECURITY_HEADERS,
  type RateBucket,
} from "../httpLimits.js";

function attachSpaFallback(app: express.Express) {
  const candidates = [
    path.resolve(process.cwd(), "public", "index.html"),
    path.resolve(import.meta.dirname, "../../public/index.html"),
  ];
  const indexHtml = candidates.find(candidate => fs.existsSync(candidate));
  app.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    if (!indexHtml) {
      next();
      return;
    }
    res.sendFile(indexHtml);
  });
}

export function createApp() {
  const app = express();
  const observability = createObservabilityMiddleware();
  const rateBuckets = new Map<string, RateBucket>();
  app.use(observability.middleware);
  app.use((_req: Request, res: Response, next: NextFunction) => {
    for (const [header, value] of Object.entries(SECURITY_HEADERS)) {
      res.setHeader(header, value);
    }
    next();
  });
  registerHealthRoute(app);
  app.use(express.json({ limit: "2mb" }));
  app.use((req: Request, res: Response, next: NextFunction) => {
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
    const result = consumeRateLimit(rateBuckets.get(key), Date.now(), windowMs, max);
    rateBuckets.set(key, result.bucket);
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
  registerStorageProxy(app);
  registerCms(app);
  registerOAuthRoutes(app);
  registerLocalOwnerLogin(app);
  app.post("/api/scheduled/reminders", processScheduledReminder);
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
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
