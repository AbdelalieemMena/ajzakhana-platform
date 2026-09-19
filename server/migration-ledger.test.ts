import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  auditMigrationFolder,
  compareMigrationLedger,
  describeLedgerStatus,
  ledgerIsHealthy,
} from "../shared/migrationLedger";

const folder = new URL("../drizzle/", import.meta.url);
const journal = JSON.parse(readFileSync(new URL("meta/_journal.json", folder), "utf8")) as {
  entries: Array<{ idx: number; tag: string }>;
};
const sqlFiles = readdirSync(folder).filter((file) => file.endsWith(".sql"));

describe("migration ledger", () => {
  it("keeps this repository's own drizzle folder consistent", () => {
    expect(auditMigrationFolder({ entries: journal.entries, sqlFiles })).toEqual([]);
    expect(journal.entries.length).toBeGreaterThan(0);
  });

  it("names a .sql file that was never registered in the journal", () => {
    const problems = auditMigrationFolder({
      entries: [{ idx: 0, tag: "0000_start" }],
      sqlFiles: ["0000_start.sql", "0001_forgotten.sql"],
    });
    expect(problems).toHaveLength(1);
    expect(problems[0]?.kind).toBe("unregistered_file");
    expect(problems[0]?.detail).toContain("0001_forgotten.sql");
  });

  it("names a journal entry whose file is gone, and a broken index run", () => {
    const problems = auditMigrationFolder({
      entries: [{ idx: 0, tag: "0000_start" }, { idx: 2, tag: "0002_late" }],
      sqlFiles: ["0000_start.sql"],
    });
    expect(problems.map((problem) => problem.kind)).toEqual(["missing_file", "index_gap"]);
  });

  it("reports a database that is behind, which is the failure this exists to catch", () => {
    const status = compareMigrationLedger({
      planned: [
        { tag: "0000_start", hash: "aaa" },
        { tag: "0001_auth", hash: "bbb" },
        { tag: "0002_seed", hash: "ccc" },
      ],
      appliedHashes: ["aaa", "bbb"],
    });
    expect(status.pending).toEqual(["0002_seed"]);
    expect(ledgerIsHealthy(status)).toBe(false);
    expect(describeLedgerStatus(status)).toContain("0002_seed");
    expect(describeLedgerStatus(status)).toContain("db:migrate");
  });

  it("reports a migration file edited after it was applied", () => {
    const status = compareMigrationLedger({
      planned: [{ tag: "0000_start", hash: "aaa" }, { tag: "0001_auth", hash: "edited" }],
      appliedHashes: ["aaa", "bbb"],
    });
    expect(status.pending).toEqual([]);
    expect(status.drifted).toEqual(["0001_auth"]);
    expect(ledgerIsHealthy(status)).toBe(false);
  });

  it("reports a database ahead of the branch, and passes when the two agree", () => {
    const ahead = compareMigrationLedger({ planned: [{ tag: "0000_start", hash: "aaa" }], appliedHashes: ["aaa", "bbb"] });
    expect(ahead.ahead).toBe(1);
    expect(ledgerIsHealthy(ahead)).toBe(false);

    const level = compareMigrationLedger({
      planned: [{ tag: "0000_start", hash: "aaa" }, { tag: "0001_auth", hash: "bbb" }],
      appliedHashes: ["aaa", "bbb"],
    });
    expect(ledgerIsHealthy(level)).toBe(true);
    expect(describeLedgerStatus(level)).toContain("2 من 2");
  });
});
