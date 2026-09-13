import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

const root = resolve(fileURLToPath(new URL("../..", import.meta.url)));

for (const file of [".env.local", ".env"]) {
  const path = resolve(root, file);
  if (existsSync(path)) config({ path, override: false });
}

export function requireDatabaseUrl() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error("DATABASE_URL غير موجود. انسخ .env.example إلى .env والصق رابط MySQL.");
    process.exit(1);
  }
  return url;
}

export { root };
