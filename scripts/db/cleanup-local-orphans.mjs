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
const [rows] = await connection.query('SELECT p.* FROM notification_preferences p LEFT JOIN users u ON u.id = p.userId WHERE u.id IS NULL ORDER BY p.id');
fs.writeFileSync('/home/ubuntu/ajzakhana-work/orphan-notification-preferences-backup.json', JSON.stringify(rows, null, 2) + '\n');
if (rows.length > 0) {
  await connection.query('DELETE p FROM notification_preferences p LEFT JOIN users u ON u.id = p.userId WHERE u.id IS NULL');
}
console.log(`removed_orphan_notification_preferences=${rows.length}`);
await connection.end();
