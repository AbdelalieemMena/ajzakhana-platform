import mysql from "mysql2/promise";
import { requireDatabaseUrl } from "./load-env.mjs";

const url = requireDatabaseUrl();
const connection = await mysql.createConnection(url);

try {
  const [[schema]] = await connection.query("SELECT DATABASE() AS name");
  const [tables] = await connection.query(
    "SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME"
  );
  const [columns] = await connection.query(
    "SELECT COLUMN_NAME AS name, COLUMN_DEFAULT AS defaultValue FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'subject_items' AND COLUMN_NAME = 'targetMinutes'"
  );

  console.log(`database=${schema.name ?? "(none)"}`);
  console.log(`tables=${tables.length}`);
  console.log(tables.map(table => table.name).join(", ") || "(empty)");
  if (columns.length) {
    console.log(`targetMinutes=ready default=${columns[0].defaultValue}`);
  } else {
    console.log("targetMinutes=missing — شغّل pnpm db:migrate");
  }
} finally {
  await connection.end();
}
