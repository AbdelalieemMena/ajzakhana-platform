import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(process.cwd(), "client", "src");
const approved = new Set(["371931", "5b334f", "9b7b3d", "fff3e5", "ead9dd", "705466"]);
const muted = new Set("806879 8e607c 80526c 9b8390 665161 6b4c60 5f3a57 613c58 765568 80552f 4f3049 5e4053 604357 6f552b a48a97 b08f9d 9a7e8d 7e4051 87677a 8f627b 89536e 6e405d 604b5b".split(" "));
const lightText = new Set("ead5df cdb8c7 d8c7d0 bfaeba f8eee7 ead9df f0dfd3 f7efdc f0e4df f5e8df f1e5dd f1d7e1 decbd7 d9c5d0 f0e5df d9c6cd e7d7df f1dfe7 e7cfae e3a5c0 d7a6b8 d8b6c9 dac6d0 cdb8c4 eee4e0 f9eee4 f1d7a4".split(" "));
const lightSurface = new Set("fffaf4 fff9f1 f6ebe2 f3e5ed efe1e2 fbf2ea f0dfe3 fff1f1 fff6f3 fff8f0 fff8ef f7eadf f1e0c4 f7dfe4 f3f8ef f3d8aa f7efdc f6e9dc ead6d9 e9d6db e6dfea e8e3d6 ecdce5 eee8d8 efd0e2 f3e3e5 fff7ee fff8e9 f0e1e2 f5dce9 f9e5bf f2e1e1 f4e4e3 f6e8e8 fff5f3 f3e1e5 f8f8f7 f1d7e1 f1e6df fff5dc f7eaed f4f8f0 f8f1f8 f5e4e4 f4e9e3".split(" "));
const darkSurface = new Set("171019 211722 241a25 2a1d2c 2d1d2c 182d2d 251b26 321e32 3a202c 2b1c30 332238 3d2340 4b2d4c 54334c 5a3c4e 3b3022 214542 1f3a38 1c141d 201722 251a28 2a1728 321b32 24121f 2b1627 261b27 382a3a".split(" "));
const accent = new Set("e8c99b eacba0 e7c291 f0c27d f4d7a1 f0d39e f3d8aa f2d8ae f1d7a4 e7cfae ead4a6 eadba5 c9a66b b99248 b8894a".split(" "));
const rose = new Set("d99ab7 e3a5c0 e28c9b f0b5c0 d9a0bb c9869f d8b6c9 c487a8 c9a66b d7a6b8".split(" "));
const plumSecondary = new Set("4d2b43 4a2543 4d2946 4d2b4a 4f2b47 5f2e50 4d2845 5b3152 5b3d42 3b2138 3a2b26 4d374a".split(" "));
const sageToGold = new Set("285f5b 56704e 567b76 4e6847 80906f 8eaa87 b7c9b0 dce7d7 e2e8dc e4ecdf dce8d6 b8ded8 6f8f83 294032".split(" "));

function luminance(hex) {
  const rgb = [0, 2, 4].map(index => Number.parseInt(hex.slice(index, index + 2), 16) / 255);
  const linear = rgb.map(value => value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function normalize(hex) {
  const value = hex.toLowerCase();
  if (approved.has(value)) return value;
  if (muted.has(value)) return "705466";
  if (lightText.has(value)) return "fff3e5";
  if (lightSurface.has(value)) return "ead9dd";
  if (darkSurface.has(value)) return value === "2d1d2c" || value === "321e32" ? "5b334f" : "371931";
  if (accent.has(value)) return "9b7b3d";
  if (rose.has(value)) return "ead9dd";
  if (plumSecondary.has(value)) return "5b334f";
  if (sageToGold.has(value)) return "9b7b3d";
  const l = luminance(value);
  if (l < 0.12) return "371931";
  if (l < 0.28) return "5b334f";
  if (l < 0.55) return "705466";
  if (l > 0.82) return "ead9dd";
  return "9b7b3d";
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path);
    else if (/\.(tsx|ts|css)$/.test(entry.name)) {
      const before = await readFile(path, "utf8");
      const after = before.replace(/#([0-9a-fA-F]{6})(?![0-9a-fA-F])/g, (_, hex) => `#${normalize(hex)}`);
      if (after !== before) await writeFile(path, after);
    }
  }
}

await walk(root);
