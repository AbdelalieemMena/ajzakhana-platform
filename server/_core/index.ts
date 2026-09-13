import "dotenv/config";
import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { processScheduledReminder } from "../reminders";
import {
  createObservabilityMiddleware,
  registerHealthRoute,
} from "./observability";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  const observability = createObservabilityMiddleware();
  app.use(observability.middleware);
  registerHealthRoute(app);
  // Keep API payloads bounded; uploads use S3 storage rather than request bodies.
  app.use(express.json({ limit: "2mb" }));
  app.use(
    express.urlencoded({
      limit: "2mb",
      extended: true,
      parameterLimit: 100,
    })
  );
  registerStorageProxy(app);
  registerOAuthRoutes(app);
  app.post("/api/scheduled/reminders", processScheduledReminder);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  // development mode uses Vite with the selected external port for HMR; production uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server, port);
  } else {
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
      next(error);
    }
  );

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
