#!/usr/bin/env node
// Counts the nine ratchet patterns of docs/brand/system/migration.json over
// the files named on the command line (or every .ts/.tsx/.css file under the
// folders named), exactly as packages/brand/lib/ratchet.ts counts them:
// matching lines per file, and matches for the one multi-line pattern.
// Test files are counted too: the app's ratchet counts them (R24).
//
// Run it from the root of your worktree:
//   node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs <file-or-folder>...
//   node /root/yuntera-audit/stage2-app/book/tools/ratchet-of.mjs --changed <base-commit> apps/shop-native/src
//
// --changed <base>: only files under the given folders that differ from <base>
// (added or modified, per `git diff --name-only --diff-filter=AM <base>`).
// Exit code 1 when any count is above 0; prints one line per file and pattern.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
let base = null;
if (args[0] === "--changed") {
  base = args[1];
  args.splice(0, 2);
}
if (args.length === 0) {
  console.error("usage: ratchet-of.mjs [--changed <base>] <file-or-folder>...");
  process.exit(2);
}
const migration = JSON.parse(readFileSync("docs/brand/system/migration.json", "utf8"));
const patterns = Object.entries(migration.ratchet).map(([name, ripgrep]) => {
  const multiline = ripgrep.includes("(?s:");
  const source = ripgrep.replaceAll("(?s:.)", "[\\s\\S]");
  return { name, regex: new RegExp(source, "g"), multiline };
});

function walk(path) {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return [path];
  const out = [];
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const child = join(path, entry.name);
    if (entry.isDirectory()) out.push(...walk(child));
    else if (/\.(ts|tsx|css)$/.test(entry.name)) out.push(child);
  }
  return out;
}

let files = [...new Set(args.flatMap(walk))].sort();
if (base) {
  const changed = new Set(
    execFileSync("git", ["diff", "--name-only", "--diff-filter=AM", base, "--", ...args], {
      encoding: "utf8",
    })
      .split("\n")
      .filter(Boolean),
  );
  files = files.filter((f) => changed.has(f));
}

function count(pattern, text) {
  const regex = new RegExp(pattern.regex.source, "g");
  if (pattern.multiline) return [...text.matchAll(regex)].length;
  let lines = 0;
  for (const line of text.split("\n")) {
    regex.lastIndex = 0;
    if (regex.test(line)) lines += 1;
  }
  return lines;
}

let total = 0;
for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const pattern of patterns) {
    const n = count(pattern, text);
    if (n > 0) {
      total += n;
      console.log(`${file}\t${pattern.name}\t${n}`);
    }
  }
}
console.log(`files ${files.length}, total ${total}`);
process.exit(total > 0 ? 1 : 0);
