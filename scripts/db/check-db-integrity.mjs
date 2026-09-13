import fs from 'node:fs';
import mysql from 'mysql2/promise';

const envText = fs.readFileSync('/home/ubuntu/ajzakhana-work/ajzakhana-platform/.env', 'utf8');
for (const rawLine of envText.split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#')) continue;
  const separator = line.indexOf('=');
  if (separator <= 0) continue;
  const key = line.slice(0, separator).trim();
  const value = line.slice(separator + 1).trim().replace(/^['"]|['"]$/g, '');
  process.env[key] = value;
}
const connection = await mysql.createConnection(process.env.DATABASE_URL);
const checks = [
  ['academic_profiles_orphans', 'SELECT COUNT(*) AS count FROM academic_profiles p LEFT JOIN users u ON u.id = p.userId WHERE u.id IS NULL'],
  ['notification_preferences_orphans', 'SELECT COUNT(*) AS count FROM notification_preferences p LEFT JOIN users u ON u.id = p.userId WHERE u.id IS NULL'],
  ['reminder_events_orphans', 'SELECT COUNT(*) AS count FROM reminder_events r LEFT JOIN users u ON u.id = r.userId WHERE u.id IS NULL'],
  ['subjects_orphans', 'SELECT COUNT(*) AS count FROM subjects s LEFT JOIN users u ON u.id = s.userId WHERE u.id IS NULL'],
  ['subject_items_orphans', 'SELECT COUNT(*) AS count FROM subject_items i LEFT JOIN users u ON u.id = i.userId WHERE u.id IS NULL'],
  ['subject_owner_mismatch', 'SELECT COUNT(*) AS count FROM subject_items i LEFT JOIN subjects s ON s.id = i.subjectId AND s.userId = i.userId WHERE s.id IS NULL'],
  ['daily_tasks_orphans', 'SELECT COUNT(*) AS count FROM daily_tasks t LEFT JOIN users u ON u.id = t.userId WHERE u.id IS NULL'],
  ['daily_worship_orphans', 'SELECT COUNT(*) AS count FROM daily_worship w LEFT JOIN users u ON u.id = w.userId WHERE u.id IS NULL'],
  ['focus_sessions_orphans', 'SELECT COUNT(*) AS count FROM focus_sessions f LEFT JOIN users u ON u.id = f.userId WHERE u.id IS NULL'],
  ['rest_selections_orphans', 'SELECT COUNT(*) AS count FROM rest_selections r LEFT JOIN users u ON u.id = r.userId WHERE u.id IS NULL'],
  ['canvas_cards_orphans', 'SELECT COUNT(*) AS count FROM canvas_cards c LEFT JOIN users u ON u.id = c.userId WHERE u.id IS NULL'],
];
for (const [name, sql] of checks) {
  const [rows] = await connection.query(sql);
  console.log(`${name}=${rows[0].count}`);
}
const [orphans] = await connection.query('SELECT p.id, p.userId FROM notification_preferences p LEFT JOIN users u ON u.id = p.userId WHERE u.id IS NULL ORDER BY p.id');
for (const row of orphans) console.log(`orphan_preference=${JSON.stringify(row)}`);
await connection.end();
