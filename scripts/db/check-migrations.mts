// Fails loudly when the database is behind what drizzle/ contains.
//
// Deploys do not run migrations on this project, so a migration can sit merged
// to main and unapplied while the live app quietly serves whatever the old
// schema and data allow. This runs in CI and can run before a deploy.
//
// With no DATABASE_URL it still enforces the offline checks and exits 0, so CI
// keeps working on a fork or before the secret is configured. Pass --require-db
// to turn a missing database into a failure instead (use that at the deploy step).
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";
import { root } from "./load-env.mjs";
import {
  auditMigrationFolder,
  compareMigrationLedger,
  describeLedgerStatus,
  ledgerIsHealthy,
} from "../../shared/migrationLedger.js";

const folder = resolve(root, "drizzle");
const journal = JSON.parse(readFileSync(resolve(folder, "meta/_journal.json"), "utf8")) as {
  entries: Array<{ idx: number; tag: string }>;
};
const sqlFiles = readdirSync(folder).filter((file) => file.endsWith(".sql"));

const problems = auditMigrationFolder({ entries: journal.entries, sqlFiles });
if (problems.length) {
  console.error("✗ مجلد الترحيلات غير متسق:");
  for (const problem of problems) console.error(`  - ${problem.detail}`);
  process.exit(1);
}
console.log(`✓ drizzle/ متسق: ${journal.entries.length} ترحيل مسجّل.`);

const planned = [...journal.entries]
  .sort((left, right) => left.idx - right.idx)
  .map((entry) => ({
    tag: entry.tag,
    hash: createHash("sha256").update(readFileSync(resolve(folder, `${entry.tag}.sql`), "utf8")).digest("hex"),
  }));

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  const message = "DATABASE_URL غير متاح، فلم تُقارَن قاعدة البيانات بـ drizzle/.";
  if (process.argv.includes("--require-db")) {
    console.error(`✗ ${message}`);
    process.exit(1);
  }
  console.warn(`⚠ ${message}`);
  process.exit(0);
}

const sql = neon(databaseUrl);
let appliedHashes: string[] = [];
try {
  const rows = (await sql`SELECT hash FROM drizzle.__drizzle_migrations ORDER BY id`) as Array<{ hash: string }>;
  appliedHashes = rows.map((row) => row.hash);
} catch (error) {
  // No ledger table at all means nothing has ever been applied here.
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`✗ تعذّرت قراءة سجل الترحيلات من قاعدة البيانات: ${detail}`);
  process.exit(1);
}

const status = compareMigrationLedger({ planned, appliedHashes });
if (!ledgerIsHealthy(status)) {
  console.error(`✗ ${describeLedgerStatus(status)}`);
  process.exit(1);
}
console.log(`✓ ${describeLedgerStatus(status)}`);
