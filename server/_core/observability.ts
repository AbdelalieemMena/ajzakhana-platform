import { missingOperatorConfig, missingProductionConfig } from "./config.js";
import { pingDb } from "../db.js";
import type { NextFunction, Request, RequestHandler, Response } from "express";

type RequestMetric = {
  method: string;
  path: string;
  status: number;
  durationMs: number;
};

export type ObservabilitySnapshot = {
  requests: number;
  errors5xx: number;
  payloadTooLarge: number;
  trpcRequests: number;
  trpcErrorRequests: number;
  trpcTotalDurationMs: number;
  trpcMaxDurationMs: number;
};

export function createObservabilityState() {
  const snapshot: ObservabilitySnapshot = {
    requests: 0,
    errors5xx: 0,
    payloadTooLarge: 0,
    trpcRequests: 0,
    trpcErrorRequests: 0,
    trpcTotalDurationMs: 0,
    trpcMaxDurationMs: 0,
  };

  return {
    record(metric: RequestMetric) {
      snapshot.requests += 1;
      if (metric.status >= 500) snapshot.errors5xx += 1;
      if (metric.status === 413) snapshot.payloadTooLarge += 1;

      if (metric.path === "/api/trpc" || metric.path.startsWith("/api/trpc/")) {
        snapshot.trpcRequests += 1;
        snapshot.trpcTotalDurationMs += metric.durationMs;
        snapshot.trpcMaxDurationMs = Math.max(
          snapshot.trpcMaxDurationMs,
          metric.durationMs
        );
        if (metric.status >= 400) snapshot.trpcErrorRequests += 1;
      }
    },
    snapshot(): ObservabilitySnapshot {
      return { ...snapshot };
    },
  };
}

function safePath(req: Request) {
  return req.path.split("?")[0].slice(0, 160);
}

function shouldLog(metric: RequestMetric) {
  return metric.status >= 400 || metric.path === "/api/trpc" || metric.path.startsWith("/api/trpc/");
}

export function createObservabilityMiddleware(
  state = createObservabilityState()
): { middleware: RequestHandler; state: typeof state } {
  const middleware: RequestHandler = (req, res, next: NextFunction) => {
    const startedAt = performance.now();
    res.on("finish", () => {
      const metric: RequestMetric = {
        method: req.method,
        path: safePath(req),
        status: res.statusCode,
        durationMs: Math.round(performance.now() - startedAt),
      };
      state.record(metric);
      if (shouldLog(metric)) {
        console.info(
          JSON.stringify({
            event: "http_request",
            method: metric.method,
            path: metric.path,
            status: metric.status,
            durationMs: metric.durationMs,
          })
        );
      }
    });
    next();
  };

  return { middleware, state };
}

// Reports readiness, not just liveness. It used to answer {"ok":true} while the
// database was unreachable and login was impossible, which made a misconfigured
// deployment look healthy. It names missing settings but never their values.
export function registerHealthRoute(app: { get: (path: string, handler: RequestHandler) => unknown }) {
  app.get("/api/health", (_req: Request, res: Response) => {
    void (async () => {
      const missing = missingProductionConfig().map(problem => problem.key);
      const warnings = missingOperatorConfig().map(problem => problem.key);
      const database = await pingDb();
      const ok = missing.length === 0 && database !== "unreachable";
      res.status(ok ? 200 : 503).json({
        ok,
        database,
        ...(missing.length ? { missingConfig: missing } : {}),
        ...(warnings.length ? { warnings } : {}),
      });
    })();
  });
}
