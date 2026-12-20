// Cross-platform launcher for setting NODE_ENV before spawning a command.
// Works on Windows PowerShell/CMD as well as Linux/macOS without extra deps.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [, , nodeEnv, command, ...args] = process.argv;
if (!nodeEnv || !command) {
  console.error("Usage: node scripts/run-with-env.mjs <NODE_ENV> <command> [...args]");
  process.exit(1);
}

const env = { ...process.env, NODE_ENV: nodeEnv };

function resolveCommand(cmd, cmdArgs) {
  if (cmd === "node") {
    return { bin: process.execPath, args: cmdArgs, shell: false };
  }
  if (process.platform === "win32") {
    const localCmd = path.resolve(process.cwd(), "node_modules", ".bin", `${cmd}.cmd`);
    if (fs.existsSync(localCmd)) {
      return { bin: "cmd.exe", args: ["/d", "/s", "/c", localCmd, ...cmdArgs], shell: false };
    }
    return { bin: "cmd.exe", args: ["/d", "/s", "/c", cmd, ...cmdArgs], shell: false };
  }
  return { bin: cmd, args: cmdArgs, shell: false };
}

const resolved = resolveCommand(command, args);
const child = spawn(resolved.bin, resolved.args, {
  stdio: "inherit",
  shell: resolved.shell,
  env,
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
