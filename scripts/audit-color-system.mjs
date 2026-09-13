import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";

const root = join(process.cwd(), "client", "src");
const approved = new Set(["371931", "5b334f", "9b7b3d", "fff3e5", "ead9dd", "705466"]);
const files = [];

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (/\.(tsx|ts|css)$/.test(entry.name)) files.push(path);
  }
}

await walk(root);
const findings = new Map();
for (const file of files) {
  const lines = (await readFile(file, "utf8")).split("\n");
  lines.forEach((line, index) => {
    for (const match of line.matchAll(/#([0-9a-fA-F]{6})(?![0-9a-fA-F])/g)) {
      const hex = match[1].toLowerCase();
      if (!approved.has(hex)) {
        const key = `#${hex}`;
        const current = findings.get(key) ?? { count: 0, locations: [] };
        current.count += 1;
        if (current.locations.length < 5) current.locations.push(`${relative(process.cwd(), file)}:${index + 1}`);
        findings.set(key, current);
      }
    }
  });
}

const sorted = [...findings.entries()].sort((a, b) => b[1].count - a[1].count);
console.log(JSON.stringify({ approved: [...approved].map(hex => `#${hex}`), nonApprovedCount: sorted.length, colors: sorted }, null, 2));
