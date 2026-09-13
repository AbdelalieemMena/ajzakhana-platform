import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(process.cwd(), "client", "src");
const replacements = new Map([
  ["232,201,155", "155,123,61"],
  ["231,194,145", "155,123,61"],
  ["246,233,220", "255,243,229"],
  ["255,243,229", "255,243,229"],
  ["224,207,216", "234,217,221"],
  ["216,199,208", "234,217,221"],
]);

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (/\.(tsx|ts|css)$/.test(entry.name)) {
      const before = await readFile(path, "utf8");
      const after = before.replace(/rgba\((\d{1,3},\d{1,3},\d{1,3})/g, (match, rgb) => {
        const next = replacements.get(rgb);
        return next ? `rgba(${next}` : match;
      });
      if (after !== before) await writeFile(path, after);
    }
  }
}

await walk(root);
