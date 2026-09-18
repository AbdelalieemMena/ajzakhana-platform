// Confirms the Neon database answers and reports what is in it.
import { neon } from "@neondatabase/serverless";
import { requireDatabaseUrl } from "./load-env.mjs";

const sql = neon(requireDatabaseUrl());

const [{ name }] = await sql`SELECT current_database() AS name`;
const tables = await sql`
  SELECT table_name AS name
  FROM information_schema.tables
  WHERE table_schema = 'public'
  ORDER BY table_name
`;

console.log(`database=${name ?? "(none)"}`);
console.log(`tables=${tables.length}`);
console.log(tables.map(table => table.name).join(", ") || "(empty)");
