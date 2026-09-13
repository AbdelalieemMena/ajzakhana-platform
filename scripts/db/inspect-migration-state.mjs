import fs from 'node:fs';
import mysql from 'mysql2/promise';
const envText = fs.readFileSync('/home/ubuntu/ajzakhana-work/ajzakhana-platform/.env', 'utf8');
for (const rawLine of envText.split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#')) continue;
  const separator = line.indexOf('=');
  if (separator <= 0) continue;
  process.env[line.slice(0, separator).trim()] = line.slice(separator + 1).trim().replace(/^['"]|['"]$/g, '');
}
const connection = await mysql.createConnection(process.env.DATABASE_URL);
const [rows] = await connection.query("SELECT TABLE_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND (REFERENCED_TABLE_NAME IS NOT NULL OR CONSTRAINT_NAME = 'subjects_id_user_unique') ORDER BY TABLE_NAME, CONSTRAINT_NAME");
for (const row of rows) console.log(JSON.stringify(row));
await connection.end();
