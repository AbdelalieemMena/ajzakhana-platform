import { getTableName } from "drizzle-orm";

export type MemoryRow = Record<string, unknown>;
export type MemoryStore = Record<string, MemoryRow[]>;

type Token =
  | { kind: "col"; name: string; table?: string }
  | { kind: "op"; op: string }
  | { kind: "val"; value: unknown }
  | { kind: "list"; values: unknown[] };

function isCountExpr(value: unknown) {
  const text = flattenToText(value);
  return text.includes("count(");
}

function flattenToText(value: unknown): string {
  if (value == null) return "";
  if (typeof value !== "object") return String(value);
  const record = value as { queryChunks?: unknown[]; value?: unknown; name?: string };
  if (record.name && "table" in record) return record.name;
  if (Array.isArray(record.queryChunks)) return record.queryChunks.map(flattenToText).join("");
  if (Array.isArray(record.value)) return record.value.map(String).join("");
  if (record.value !== undefined) return String(record.value);
  return "";
}

function tokensFrom(value: unknown): Token[] {
  if (value == null) return [];
  if (typeof value !== "object") return [{ kind: "val", value }];
  if (Array.isArray(value)) {
    if (value.every((item) => item && typeof item === "object" && "value" in (item as object))) {
      return [{ kind: "list", values: value.map((item) => (item as { value: unknown }).value) }];
    }
    return value.flatMap(tokensFrom);
  }
  const record = value as { queryChunks?: unknown[]; value?: unknown; name?: string; table?: unknown };
  if (record.name && record.table) {
    let table: string | undefined;
    try {
      table = getTableName(record.table as never);
    } catch {
      table = undefined;
    }
    return [{ kind: "col", name: record.name, table }];
  }
  if (Array.isArray(record.queryChunks)) return record.queryChunks.flatMap(tokensFrom);
  if (Array.isArray(record.value) && record.value.every((item) => typeof item === "string")) {
    const text = record.value.join("");
    const op = text.trim();
    if (!op) return [];
    if (op === "(" || op === ")") return [];
    if (op === "and") return [{ kind: "op", op: "and" }];
    if (op === "or") return [{ kind: "op", op: "or" }];
    if (["=", ">", ">=", "<", "<=", "in", "is", "desc"].includes(op) || op === "not") {
      return [{ kind: "op", op }];
    }
    return [];
  }
  if ("value" in record) return [{ kind: "val", value: record.value }];
  return [];
}

function coerce(value: unknown) {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "boolean") return value ? 1 : 0;
  return value;
}

function compare(left: unknown, op: string, right: unknown) {
  const a = coerce(left);
  const b = coerce(right);
  switch (op) {
    case "=":
      return a === b || String(a) === String(b);
    case ">":
      return Number(a) > Number(b);
    case ">=":
      return Number(a) >= Number(b);
    case "<":
      return Number(a) < Number(b);
    case "<=":
      return Number(a) <= Number(b);
    default:
      return false;
  }
}

function matchRow(row: MemoryRow, condition: unknown): boolean {
  if (!condition) return true;
  const tokens = tokensFrom(condition);
  const parts: boolean[] = [];
  const combinators: Array<"and" | "or"> = [];
  for (let index = 0; index < tokens.length; ) {
    const token = tokens[index];
    if (token.kind === "op" && (token.op === "and" || token.op === "or")) {
      combinators.push(token.op);
      index += 1;
      continue;
    }
    if (token.kind === "col") {
      const op = tokens[index + 1];
      const rhs = tokens[index + 2];
      if (op?.kind !== "op") {
        index += 1;
        continue;
      }
      if (op.op === "in" && rhs?.kind === "list") {
        parts.push(rhs.values.some((item) => compare(row[token.name], "=", item)));
        index += 3;
        continue;
      }
      if (rhs?.kind === "val") {
        parts.push(compare(row[token.name], op.op, rhs.value));
        index += 3;
        continue;
      }
    }
    index += 1;
  }
  if (!parts.length) return true;
  return parts.reduce((acc, part, offset) => {
    if (offset === 0) return part;
    return combinators[offset - 1] === "or" ? acc || part : acc && part;
  }, false);
}

function projectRow(row: MemoryRow, projection: unknown, joined: MemoryRow | null, leftTableName: string) {
  if (!projection || Object.keys(projection as object).length === 0) return { ...row };
  const entries = Object.entries(projection as Record<string, unknown>);
  if (entries.some(([, value]) => isCountExpr(value))) return null;
  const result: MemoryRow = {};
  for (const [key, value] of entries) {
    try {
      const tableName = getTableName(value as never);
      if (tableName) {
        result[key] = tableName === leftTableName ? { ...row } : joined ? { ...joined } : null;
        continue;
      }
    } catch {
      /* column or expression */
    }
    if (value && typeof value === "object" && "name" in value && "table" in value) {
      const column = value as { name: string; table: unknown };
      let fromJoin = false;
      try {
        fromJoin = Boolean(joined) && getTableName(column.table as never) !== leftTableName;
      } catch {
        fromJoin = false;
      }
      result[key] = (fromJoin && joined ? joined : row)[column.name];
      continue;
    }
    result[key] = row[key];
  }
  return result;
}

function thenable<T>(run: () => T) {
  const promise = Promise.resolve().then(run);
  return {
    then: promise.then.bind(promise),
    catch: promise.catch.bind(promise),
    finally: promise.finally.bind(promise),
  };
}

// Postgres RETURNING: the statement resolves to the affected rows. Drizzle lets
// the caller pick columns, and every call site here asks only for the id.
function returningThenable(run: () => MemoryRow[]) {
  // The statement must run exactly once however it is consumed. Awaiting the
  // builder and calling .returning() would otherwise each execute the write,
  // inserting twice or re-running an update against rows it already changed.
  let cached: MemoryRow[] | null = null;
  const once = () => (cached ??= run());
  return {
    ...thenable(once),
    returning(projection?: Record<string, unknown>) {
      return thenable(() => {
        const affected = once();
        if (!projection) return affected;
        const keys = Object.keys(projection);
        return affected.map(row => {
          const picked: MemoryRow = {};
          for (const key of keys) picked[key] = row[key];
          return picked;
        });
      });
    },
  };
}

function cloneStore(store: MemoryStore): MemoryStore {
  return structuredClone(store);
}

export function createPaymentMemory() {
  const store: MemoryStore = {
    users: [],
    business_plans: [],
    business_discounts: [],
    business_payment_methods: [],
    business_audit_logs: [],
    subscription_orders: [],
    user_access_grants: [],
    organizations: [],
    organization_members: [],
    academic_profiles: [],
  };
  const counters: Record<string, number> = {};
  let breakSeatCount = false;
  let breakEntitlementRead = false;

  function nextId(table: string) {
    counters[table] = (counters[table] ?? 0) + 1;
    return counters[table];
  }

  function rows(table: unknown) {
    const name = getTableName(table as never);
    if (!store[name]) store[name] = [];
    return store[name];
  }

  function api() {
    const self: {
      select: (projection?: unknown) => Record<string, unknown>;
      insert: (table: unknown) => { values: (input: MemoryRow | MemoryRow[]) => unknown };
      update: (table: unknown) => { set: (values: MemoryRow) => { where: (condition: unknown) => unknown } };
      delete: (table: unknown) => { where: (condition: unknown) => unknown };
      execute: () => unknown;
      transaction: <T>(fn: (tx: unknown) => Promise<T>) => Promise<T>;
    } = {
      select(projection?: unknown) {
        const state: {
          from?: unknown;
          where?: unknown;
          order?: string;
          limit?: number;
          join?: { table: unknown; type: "left" | "inner"; on: unknown };
        } = {};
        const builder: Record<string, unknown> = {
          from(table: unknown) {
            state.from = table;
            return builder;
          },
          where(condition: unknown) {
            state.where = condition;
            return builder;
          },
          orderBy(expr: unknown) {
            const orderTokens = tokensFrom(expr);
            const col = orderTokens.find((token) => token.kind === "col");
            state.order = col && col.kind === "col" ? col.name : undefined;
            return builder;
          },
          limit(countValue: number) {
            state.limit = countValue;
            return builder;
          },
          leftJoin(table: unknown, on: unknown) {
            state.join = { table, type: "left", on };
            return builder;
          },
          innerJoin(table: unknown, on: unknown) {
            state.join = { table, type: "inner", on };
            return builder;
          },
          then(onFulfilled?: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) {
            return thenable(() => runSelect(projection, state)).then(onFulfilled, onRejected);
          },
        };
        return builder;
      },
      insert(table: unknown) {
        return {
          values(input: MemoryRow | MemoryRow[]) {
            return returningThenable(() => {
              const list = Array.isArray(input) ? input : [input];
              const name = getTableName(table as never);
              const inserted: MemoryRow[] = [];
              for (const item of list) {
                const row: MemoryRow = {
                  isRevoked: false,
                  isActive: true,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                  ...item,
                };
                if (row.id == null) row.id = nextId(name);
                else counters[name] = Math.max(counters[name] ?? 0, Number(row.id));
                rows(table).push(row);
                inserted.push(row);
              }
              return inserted;
            });
          },
        };
      },
      update(table: unknown) {
        return {
          set(values: MemoryRow) {
            return {
              where(condition: unknown) {
                return returningThenable(() => {
                  const affected: MemoryRow[] = [];
                  for (const row of rows(table)) {
                    if (!matchRow(row, condition)) continue;
                    Object.assign(row, values, { updatedAt: new Date() });
                    affected.push(row);
                  }
                  return affected;
                });
              },
            };
          },
        };
      },
      delete(table: unknown) {
        return {
          where(condition: unknown) {
            return thenable(() => {
              const name = getTableName(table as never);
              const next = rows(table).filter((row) => !matchRow(row, condition));
              const removed = rows(table).filter((row) => matchRow(row, condition));
              store[name] = next;
              return removed;
            });
          },
        };
      },
      execute() {
        return thenable(() => []);
      },
      async transaction<T>(fn: (tx: unknown) => Promise<T>) {
        const snapshot = cloneStore(store);
        const snapshotCounters = { ...counters };
        try {
          return await fn(self);
        } catch (error) {
          for (const key of Object.keys(store)) store[key] = snapshot[key] ?? [];
          Object.assign(counters, snapshotCounters);
          throw error;
        }
      },
    };
    return self;
  }

  function runSelect(
    projection: unknown,
    state: {
      from?: unknown;
      where?: unknown;
      order?: string;
      limit?: number;
      join?: { table: unknown; type: "left" | "inner"; on: unknown };
    }
  ) {
    if (!state.from) return [];
    const name = getTableName(state.from as never);
    if (breakSeatCount && name === "organization_members" && isCountExpr(Object.values((projection ?? {}) as object)[0])) {
      return [{}];
    }
    if (breakEntitlementRead && name === "user_access_grants") {
      throw new Error('relation "user_access_grants" is unavailable');
    }
    let list = rows(state.from).map((row) => ({ ...row }));
    let joinedById: Array<MemoryRow | null> = list.map(() => null);
    if (state.join) {
      const rightRows = rows(state.join.table);
      const next: MemoryRow[] = [];
      const nextJoined: Array<MemoryRow | null> = [];
      for (const left of list) {
        const match = rightRows.find((right) => matchJoin(left, right, state.join!.on, getTableName(state.join!.table as never)));
        if (state.join.type === "inner" && !match) continue;
        next.push(left);
        nextJoined.push(match ?? null);
      }
      list = next;
      joinedById = nextJoined;
    }
    const filtered = list
      .map((row, index) => ({ row, joined: joinedById[index] ?? null }))
      .filter((item) => matchRow(item.row, state.where));
    if (state.order) {
      filtered.sort((a, b) => {
        const left = a.row[state.order!] as number | Date;
        const right = b.row[state.order!] as number | Date;
        return Number(coerce(right)) - Number(coerce(left));
      });
    }
    const sliced = state.limit ? filtered.slice(0, state.limit) : filtered;
    if (projection && Object.values(projection as object).some(isCountExpr)) {
      return [{ value: sliced.length }];
    }
    return sliced.map((item) => projectRow(item.row, projection, item.joined, name) ?? item.row);
  }

  function matchJoin(left: MemoryRow, right: MemoryRow, on: unknown, rightName: string) {
    const cols = tokensFrom(on).filter((token): token is { kind: "col"; name: string; table?: string } => token.kind === "col");
    if (cols.length >= 2) {
      const leftCol = cols.find((col) => col.table !== rightName) ?? cols[0];
      const rightCol = cols.find((col) => col.table === rightName) ?? cols[1];
      return compare(left[leftCol.name], "=", right[rightCol.name]);
    }
    return matchRow({ ...left, ...right }, on);
  }

  return {
    store,
    db: api(),
    breakSeatCount() {
      breakSeatCount = true;
    },
    breakEntitlementRead() {
      breakEntitlementRead = true;
    },
    restoreEntitlementRead() {
      breakEntitlementRead = false;
    },
    restoreSeatCount() {
      breakSeatCount = false;
    },
    reset() {
      breakSeatCount = false;
      breakEntitlementRead = false;
      for (const key of Object.keys(store)) store[key] = [];
      for (const key of Object.keys(counters)) delete counters[key];
    },
    seedUser(row: MemoryRow) {
      const name = "users";
      const id = row.id ?? nextId(name);
      const user = { role: "user", createdAt: new Date(), lastSignedIn: new Date(), ...row, id };
      store.users.push(user);
      return user;
    },
    seedPaymentMethod(row: MemoryRow) {
      const name = "business_payment_methods";
      const id = row.id ?? nextId(name);
      const method = { isEnabled: true, notes: null, createdAt: new Date(), updatedAt: new Date(), ...row, id };
      store.business_payment_methods.push(method);
      return method;
    },
    seedPlan(row: MemoryRow) {
      const name = "business_plans";
      const id = row.id ?? nextId(name);
      const plan = {
        currency: "EGP",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...row,
        id,
      };
      store.business_plans.push(plan);
      return plan;
    },
  };
}
