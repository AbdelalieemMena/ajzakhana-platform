import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from "vite";

// =============================================================================
// Manus Debug Collector - Vite Plugin
// Writes browser logs directly to files, trimmed when exceeding size limit
// =============================================================================

const PROJECT_ROOT = import.meta.dirname;
const LOG_DIR = path.join(PROJECT_ROOT, ".manus-logs");
const MAX_LOG_SIZE_BYTES = 1 * 1024 * 1024; // 1MB per log file
const TRIM_TARGET_BYTES = Math.floor(MAX_LOG_SIZE_BYTES * 0.6); // Trim to 60% to avoid constant re-trimming

type LogSource = "browserConsole" | "networkRequests" | "sessionReplay";

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function trimLogFile(logPath: string, maxSize: number) {
  try {
    if (!fs.existsSync(logPath) || fs.statSync(logPath).size <= maxSize) {
      return;
    }

    const lines = fs.readFileSync(logPath, "utf-8").split("\n");
    const keptLines: string[] = [];
    let keptBytes = 0;

    // Keep newest lines (from end) that fit within 60% of maxSize
    const targetSize = TRIM_TARGET_BYTES;
    for (let i = lines.length - 1; i >= 0; i--) {
      const lineBytes = Buffer.byteLength(`${lines[i]}\n`, "utf-8");
      if (keptBytes + lineBytes > targetSize) break;
      keptLines.unshift(lines[i]);
      keptBytes += lineBytes;
    }

    fs.writeFileSync(logPath, keptLines.join("\n"), "utf-8");
  } catch {
    /* ignore trim errors */
  }
}

function writeToLogFile(source: LogSource, entries: unknown[]) {
  if (entries.length === 0) return;

  ensureLogDir();
  const logPath = path.join(LOG_DIR, `${source}.log`);

  // Format entries with timestamps
  const lines = entries.map((entry) => {
    const ts = new Date().toISOString();
    return `[${ts}] ${JSON.stringify(entry)}`;
  });

  // Append to log file
  fs.appendFileSync(logPath, `${lines.join("\n")}\n`, "utf-8");

  // Trim if exceeds max size
  trimLogFile(logPath, MAX_LOG_SIZE_BYTES);
}

/**
 * Vite plugin to collect browser debug logs
 * - POST /__manus__/logs: Browser sends logs, written directly to files
 * - Files: browserConsole.log, networkRequests.log, sessionReplay.log
 * - Auto-trimmed when exceeding 1MB (keeps newest entries)
 */
function vitePluginManusDebugCollector(): Plugin {
  return {
    name: "manus-debug-collector",

    transformIndexHtml(html) {
      if (process.env.NODE_ENV === "production") {
        return html;
      }
      return {
        html,
        tags: [
          {
            tag: "script",
            attrs: {
              src: "/__manus__/debug-collector.js",
              defer: true,
            },
            injectTo: "head",
          },
        ],
      };
    },

    configureServer(server: ViteDevServer) {
      // POST /__manus__/logs: Browser sends logs (written directly to files)
      server.middlewares.use("/__manus__/logs", (req, res, next) => {
        if (req.method !== "POST") {
          return next();
        }

        const handlePayload = (payload: any) => {
          // Write logs directly to files
          if (payload.consoleLogs?.length > 0) {
            writeToLogFile("browserConsole", payload.consoleLogs);
          }
          if (payload.networkRequests?.length > 0) {
            writeToLogFile("networkRequests", payload.networkRequests);
          }
          if (payload.sessionEvents?.length > 0) {
            writeToLogFile("sessionReplay", payload.sessionEvents);
          }

          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ success: true }));
        };

        const reqBody = (req as { body?: unknown }).body;
        if (reqBody && typeof reqBody === "object") {
          try {
            handlePayload(reqBody);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
          return;
        }

        let body = "";
        req.on("data", (chunk) => {
          body += chunk.toString();
        });

        req.on("end", () => {
          try {
            const payload = JSON.parse(body);
            handlePayload(payload);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
        });
      });
    },
  };
}

// Umami analytics, injected only when both variables are configured. The
// tag used to live in index.html with %VITE_…% placeholders, which Vite leaves
// untouched when the variables are unset, so every page requested a URL that
// literally contained "%VITE_ANALYTICS_ENDPOINT%".
function vitePluginAnalytics(): Plugin {
  let env: Record<string, string> = {};
  return {
    name: "ajzakhana-analytics",
    configResolved(config) {
      env = loadEnv(config.mode, config.envDir || process.cwd(), "VITE_");
    },
    transformIndexHtml() {
      const endpoint = env.VITE_ANALYTICS_ENDPOINT?.trim();
      const websiteId = env.VITE_ANALYTICS_WEBSITE_ID?.trim();
      if (!endpoint || !websiteId) return [];
      return [
        {
          tag: "script",
          attrs: {
            defer: true,
            src: `${endpoint.replace(/\/+$/, "")}/umami`,
            "data-website-id": websiteId,
          },
          injectTo: "body",
        },
      ];
    },
  };
}

// jsx-loc stamps every element with data-loc="file:line" for the Manus editor.
// Dev only: in production it added ~3k attributes to the bundle and published
// source paths.
const plugins = [
  react(),
  tailwindcss(),
  ...(process.env.NODE_ENV === "production" ? [] : [jsxLocPlugin()]),
  vitePluginManusDebugCollector(),
  vitePluginAnalytics(),
];

export default defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: process.env.VERCEL
      ? path.resolve(import.meta.dirname, "public")
      : path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        // Keep React and its consumers in Rollup's automatically ordered chunks.
        // Splitting React, wouter, and the fallback vendor bucket manually creates
        // a circular ESM dependency in production (react-core <-> vendor), which
        // can execute React's export object before it has been initialized.
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          // recharts is only used by the lazy Analytics page. Giving it a manual
          // chunk made Rollup move its unassigned dependencies (React among
          // them) into that chunk, so every page preloaded 427 kB of charts
          // just to get React. Left alone, it rides with the Analytics chunk.
          if (id.includes("framer-motion")) return "motion";
          if (id.includes("@radix-ui") || id.includes("lucide-react") || id.includes("sonner")) return "ui";
          if (id.includes("@tanstack") || id.includes("@trpc")) return "data-client";
          if (id.includes("react-hook-form") || id.includes("@hookform")) return "forms";
          if (id.includes("date-fns") || id.includes("react-day-picker")) return "date";
          // Do not manually place React, ReactDOM, wouter, or unclassified
          // dependencies into a shared fallback chunk.
          return undefined;
        },
      },
    },
  },
  server: {
    host: true,
    allowedHosts: [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer",
      "localhost",
      "127.0.0.1",
    ],
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
