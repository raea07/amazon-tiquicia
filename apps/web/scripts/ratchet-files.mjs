/**
 * The look's ratchet (SISTEMA.md §2.5 phase B) for single files of the shop:
 * how many lines of each file still use a pattern of the old look. A page
 * group checks the files it rebuilt with it; each must count 0 for every
 * pattern. The patterns are those of docs/brand/system/migration.json
 * ("ratchet"), read and counted by packages/brand's own counter
 * (packages/brand/lib/ratchet.ts), the one that writes
 * packages/brand/ratchet/web.json.
 *
 *   node apps/web/scripts/ratchet-files.mjs apps/web/src/app/[lang]/carrito/page.tsx …
 *   node apps/web/scripts/ratchet-files.mjs --since ff23071
 *
 * With --since, it checks every .ts, .tsx and .css file under apps/web/src
 * that changed after that commit (and still exists). It prints each file
 * with a count above 0 and the patterns it matched, and ends with exit code
 * 1 when any file has one, 0 when none has.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { countPattern, ratchetPatterns } from "../../../packages/brand/lib/ratchet.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const patterns = ratchetPatterns(
  JSON.parse(readFileSync(`${root}docs/brand/system/migration.json`, "utf8")),
);

const args = process.argv.slice(2);
let files = args;
if (args[0] === "--since") {
  if (!args[1]) throw new Error("--since needs a commit");
  files = execFileSync("git", ["diff", "--name-only", args[1], "--", "apps/web/src"], {
    cwd: root,
  })
    .toString()
    .split("\n")
    .filter((file) => /\.(ts|tsx|css)$/.test(file) && existsSync(`${root}${file}`));
}
if (files.length === 0) {
  console.error("Name the files to check, or --since <commit>.");
  process.exit(2);
}

let dirty = 0;
for (const file of files) {
  const path = existsSync(file) ? file : `${root}${file}`;
  const text = readFileSync(path, "utf8");
  const found = patterns
    .map((pattern) => [pattern.name, countPattern(pattern, text)])
    .filter(([, count]) => count > 0);
  if (found.length > 0) {
    dirty += 1;
    console.info(`${file}: ${found.map(([name, count]) => `${name} ${count}`).join("; ")}`);
  }
}
console.info(`${files.length} files checked, ${dirty} with a pattern of the old look.`);
process.exit(dirty > 0 ? 1 : 0);
