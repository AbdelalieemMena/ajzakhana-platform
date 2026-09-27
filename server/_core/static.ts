import express, { type Express } from "express";
import fs from "node:fs";
import type { ServerResponse } from "node:http";
import path from "node:path";

// Vite fingerprints everything under /assets/, so a given URL never changes
// content and can be cached for good. The entry points that name those files
// (index.html, the service worker, the manifest) must be revalidated on every
// load, or a deploy stays invisible until the cache happens to expire.
const REVALIDATE_FILES = new Set(["index.html", "sw.js", "manifest.json"]);

export function setStaticCacheHeaders(res: ServerResponse, filePath: string) {
  const normalised = filePath.split(path.sep).join("/");
  if (REVALIDATE_FILES.has(path.basename(filePath))) {
    res.setHeader("Cache-Control", "no-cache");
  } else if (normalised.includes("/assets/")) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  }
}

export const staticOptions = { setHeaders: setStaticCacheHeaders };

export function serveStatic(app: Express) {
  const distPath =
    process.env.NODE_ENV === "development"
      ? path.resolve(import.meta.dirname, "../..", "dist", "public")
      : path.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    console.error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }

  app.use(express.static(distPath, staticOptions));
  app.use((req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    const indexHtml = path.resolve(distPath, "index.html");
    if (!fs.existsSync(indexHtml)) {
      next();
      return;
    }
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(indexHtml);
  });
}
