import { spawn } from "node:child_process";
import { requireDatabaseUrl, root } from "./load-env.mjs";

requireDatabaseUrl();

const child = spawn("npx", ["drizzle-kit", "migrate"], {
  cwd: root,
  stdio: "inherit",
  shell: true,
  env: process.env,
});

child.on("exit", code => {
  process.exit(code ?? 1);
});
