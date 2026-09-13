import fs from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";

const baseUrl = process.env.PERF_BASE_URL ?? "http://127.0.0.1:3000";
const routes = ["/", "/today", "/space"];

for (const route of routes) {
  const startedAt = performance.now();
  const response = await fetch(`${baseUrl}${route}`);
  const body = await response.arrayBuffer();
  const elapsedMs = Math.round(performance.now() - startedAt);
  console.log(JSON.stringify({ route, status: response.status, bytes: body.byteLength, elapsedMs }));
  if (!response.ok) process.exitCode = 1;
}

const assetsDir = path.resolve("dist/public/assets");
const files = (await fs.readdir(assetsDir)).filter((file) => file.endsWith(".js"));
const assets = await Promise.all(files.map(async (file) => {
  const content = await fs.readFile(path.join(assetsDir, file));
  return { file, bytes: content.byteLength, gzipBytes: gzipSync(content).byteLength };
}));

assets.sort((a, b) => b.gzipBytes - a.gzipBytes);
console.log(JSON.stringify({ javascriptAssets: assets, initialChunkBudgetGzipBytes: 250_000 }));
if ((assets.find((asset) => asset.file.startsWith("index-"))?.gzipBytes ?? 0) > 250_000) {
  console.error("Initial application chunk exceeds the 250KB gzip budget.");
  process.exitCode = 1;
}
