import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic } from "./static";
import { processScheduledReminder } from "../reminders";
import {
  createObservabilityMiddleware,
  registerHealthRoute,
} from "./observability";
import { registerCms } from "../cms/cms.bootstrap";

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
  app.use(observability.middleware);
  registerHealthRoute(app);
  app.use(express.json({ limit: "2mb" }));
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
