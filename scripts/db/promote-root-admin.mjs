import mysql from "mysql2/promise";
import { requireDatabaseUrl } from "./load-env.mjs";

const email = "abmena333@gmail.com";
const conn = await mysql.createConnection(requireDatabaseUrl());
const [rows] = await conn.query(
  "SELECT id, role FROM users WHERE LOWER(TRIM(email)) = ?",
  [email]
);
const updated = rows.length
  ? (
      await conn.query(
        "UPDATE users SET role = 'admin' WHERE LOWER(TRIM(email)) = ? AND role <> 'admin'",
        [email]
      )
    )[0].affectedRows
  : 0;
console.log(JSON.stringify({ matches: rows.length, users: rows, updated }));
await conn.end();
