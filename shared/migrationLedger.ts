// A migration merged to main is not a migration applied to production: this
// project runs `pnpm db:migrate` by hand, so the two can drift apart silently
// and the first symptom is a student meeting a page with missing data. These
// are the pure comparisons behind `pnpm db:check`; the script around them does
// the file and database reads.

export type JournalEntry = { idx: number; tag: string };

export type LedgerProblem = {
  kind: "unregistered_file" | "missing_file" | "index_gap";
  detail: string;
};

// Catches the mistake that never reaches the database at all: a .sql file added
// to drizzle/ without a _journal.json entry is simply never applied, anywhere.
export function auditMigrationFolder(input: { entries: JournalEntry[]; sqlFiles: string[] }): LedgerProblem[] {
  const problems: LedgerProblem[] = [];
  const tags = input.entries.map((entry) => entry.tag);
  const files = input.sqlFiles.map((file) => file.replace(/\.sql$/, ""));
  for (const file of files) {
    if (!tags.includes(file)) {
      problems.push({ kind: "unregistered_file", detail: `drizzle/${file}.sql غير مسجّل في _journal.json، فلن يُطبَّق أبدًا.` });
    }
  }
  for (const tag of tags) {
    if (!files.includes(tag)) {
      problems.push({ kind: "missing_file", detail: `_journal.json يشير إلى ${tag}.sql وهو غير موجود في drizzle/.` });
    }
  }
  [...input.entries]
    .sort((left, right) => left.idx - right.idx)
    .forEach((entry, position) => {
      if (entry.idx !== position) {
        problems.push({ kind: "index_gap", detail: `ترتيب الترحيلات منقطع عند ${entry.tag} (idx=${entry.idx}، المتوقع ${position}).` });
      }
    });
  return problems;
}

export type LedgerStatus = {
  planned: number;
  applied: number;
  pending: string[];
  drifted: string[];
  ahead: number;
};

// drizzle applies migrations in journal order and stores the sha256 of each
// file, so comparing position by position answers both questions at once:
// what has not run yet, and what ran from a file that has since been edited.
export function compareMigrationLedger(input: {
  planned: Array<{ tag: string; hash: string }>;
  appliedHashes: string[];
}): LedgerStatus {
  const pending: string[] = [];
  const drifted: string[] = [];
  input.planned.forEach((migration, position) => {
    if (position >= input.appliedHashes.length) {
      pending.push(migration.tag);
      return;
    }
    if (input.appliedHashes[position] !== migration.hash) drifted.push(migration.tag);
  });
  return {
    planned: input.planned.length,
    applied: input.appliedHashes.length,
    pending,
    drifted,
    ahead: Math.max(0, input.appliedHashes.length - input.planned.length),
  };
}

export function ledgerIsHealthy(status: LedgerStatus) {
  return status.pending.length === 0 && status.drifted.length === 0 && status.ahead === 0;
}

export function describeLedgerStatus(status: LedgerStatus) {
  if (status.pending.length) {
    return `قاعدة البيانات متأخرة عن drizzle/: ${status.pending.length} ترحيل لم يُطبَّق (${status.pending.join(", ")}). شغّل pnpm db:migrate.`;
  }
  if (status.drifted.length) {
    return `ملفات ترحيل عُدّلت بعد تطبيقها: ${status.drifted.join(", ")}. أنشئ ترحيلًا جديدًا بدل تعديل القديم.`;
  }
  if (status.ahead) {
    return `قاعدة البيانات مطبِّقة ${status.ahead} ترحيلًا غير موجود في drizzle/. الفرع أقدم من الإنتاج.`;
  }
  return `قاعدة البيانات محدّثة: ${status.applied} من ${status.planned} ترحيل مطبَّق.`;
}
