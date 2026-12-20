#!/usr/bin/env node
// Lists every use, in apps/shop-native/src, of a kit part or kit helper that
// writes words of its own and so must be given the app's language:
//   <ErrorState ...>, <LoadingState ...>, <ScreenErrorBoundary ...>  (a `locale=` prop)
//   messageOf(...), signInMessage(...), signUpMessage(...),
//   formatDate(...), formatDateTime(...)                              (an argument named `locale`)
// and the helpers of @yuntera/core that the shop calls and that write Spanish
// unless given a language (book check round 3, M2; ruling R32):
//   myCaseStatusWord(...), myCaseDueText(...), myCaseNoAnswerText(...),
//   checkComplaint(...), complaintFiledText(...), statusWordMap(...)  (an argument named `locale`)
// and says which of them do not pass it. Only the call's OWN arguments count:
// `myCaseDueText(kind, formatDate(day, undefined, locale))` still lacks its
// own `locale` (the inner call's does not count). Test files are skipped.
// Core's Spanish-only constants used by name (not in an import line) count
// too, each as a use without locale: COMPLAINT_PROMISE, REFUND_TIME,
// SERVICE_DAYS_NOTE, SERVICE_HOURS_TEXT; use core's functions that take the
// language: complaintPromise({ locale }), refundTime({ locale }),
// serviceDaysNote({ locale }), serviceHoursText(undefined, { locale }).
// `export { ScreenErrorBoundary as ErrorBoundary }` is reported too: the shop
// must export its own `ErrorBoundary` that passes the language.
// It also lists the kit's legacy DEFAULT WORDS, which take no locale and stay
// Spanish on an English phone (book check round 2, N3):
//   <TextField ... optional ...>   the legacy field writes LEGACY_OPTIONAL_MARK
//                                  «(opcional)» (packages/expo-kit/src/ui/fields.tsx:26-30):
//                                  use <CarretaTextField optionalMark={w.shell.form.optional}>
//   <Button ... loading=... >      without loadingLabel=, the legacy button writes
//                                  LEGACY_LOADING_WORDS «Un momento…»
//                                  (packages/expo-kit/src/carreta/adapters.ts:54-60):
//                                  pass loadingLabel={w.shell.busy.oneMoment} (or a
//                                  more specific word of the area), or use CarretaButton
//                                  with loading={...}
//   LEGACY_OPTIONAL_MARK, LEGACY_LOADING_WORDS used by name in the app.
// Each of these counts as a use and, until fixed, as a use "without locale".
//
// Run it from the root of your worktree:
//   node /root/yuntera-audit/stage2-app/book/tools/locale-wiring.mjs [folder]   (default apps/shop-native/src)
// Prints one line per use without the language, then
// "uses N, without locale M"; exit code 1 when M > 0.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? "apps/shop-native/src";
const TAGS = ["ErrorState", "LoadingState", "ScreenErrorBoundary"];
const CALLS = [
  "messageOf",
  "signInMessage",
  "signUpMessage",
  "formatDate",
  "formatDateTime",
  "myCaseStatusWord",
  "myCaseDueText",
  "myCaseNoAnswerText",
  "checkComplaint",
  "complaintFiledText",
  "statusWordMap",
];
const CORE_CONSTANTS = {
  COMPLAINT_PROMISE: "complaintPromise({ locale })",
  REFUND_TIME: "refundTime({ locale })",
  SERVICE_DAYS_NOTE: "serviceDaysNote({ locale })",
  SERVICE_HOURS_TEXT: "serviceHoursText(undefined, { locale })",
};

function walk(path) {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return [path];
  const out = [];
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const child = join(path, entry.name);
    if (entry.isDirectory()) out.push(...walk(child));
    else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) out.push(child);
  }
  return out;
}

/** The text from `start` to the matching closer, counting (), {}, [] and skipping strings. */
function balanced(text, start, open, close) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === "\\") i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if (ch === "(" || ch === "{" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "}" || ch === "]") {
      depth -= 1;
      if (depth === 0 && close === ")" && ch === ")") return text.slice(start, i + 1);
    } else if (depth === 0 && open === "<" && ch === ">") return text.slice(start, i + 1);
  }
  return text.slice(start);
}

const LEGACY = [
  { tag: "TextField", bad: (t) => /\soptional(?=[\s=/>])/.test(t), why: "legacy optional mark «(opcional)»: use CarretaTextField optionalMark={w.shell.form.optional}" },
  { tag: "Button", bad: (t) => /\bloading=/.test(t) && !/\bloadingLabel=/.test(t), why: "legacy busy words «Un momento…»: pass loadingLabel={w.shell.busy.oneMoment} or a word of the area" },
];

/** A call's own arguments: the text of `call` ("(...)") without what nested parentheses hold. */
function ownArguments(call) {
  let depth = 0;
  let quote = null;
  let out = "";
  for (let i = 0; i < call.length; i += 1) {
    const ch = call[i];
    if (quote) {
      if (depth <= 1) out += ch;
      if (ch === "\\") {
        i += 1;
        if (depth <= 1) out += call[i] ?? "";
      } else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      quote = ch;
      if (depth <= 1) out += ch;
      continue;
    }
    if (ch === "(") {
      depth += 1;
      if (depth <= 1) out += ch;
      continue;
    }
    if (ch === ")") {
      if (depth <= 1) out += ch;
      depth -= 1;
      continue;
    }
    if (depth <= 1) out += ch;
  }
  return out;
}

/** [start, end) of every import statement, so names in import lines are not counted. */
function importRanges(text) {
  return [...text.matchAll(/^import\s[\s\S]*?from\s*["'][^"']+["'];?/gm)].map((m) => [
    m.index,
    m.index + m[0].length,
  ]);
}

const lineOf = (text, index) => text.slice(0, index).split("\n").length;
let uses = 0;
let missing = 0;
for (const file of walk(root).sort()) {
  const text = readFileSync(file, "utf8");
  for (const name of TAGS) {
    for (const m of text.matchAll(new RegExp(`<${name}\\b`, "g"))) {
      uses += 1;
      const tag = balanced(text, m.index, "<", ">");
      if (!/\blocale=/.test(tag)) {
        missing += 1;
        console.log(`${file}:${lineOf(text, m.index)}\t<${name}> without locale=`);
      }
    }
    for (const m of text.matchAll(new RegExp(`export\\s*\\{[^}]*\\b${name}\\b[^}]*\\}`, "g"))) {
      uses += 1;
      missing += 1;
      console.log(`${file}:${lineOf(text, m.index)}\tre-exports ${name}: export a wrapper that passes locale`);
    }
  }
  for (const { tag: name, bad, why } of LEGACY) {
    for (const m of text.matchAll(new RegExp(`<${name}\\b`, "g"))) {
      const tag = balanced(text, m.index, "<", ">");
      if (!bad(tag)) continue;
      uses += 1;
      missing += 1;
      console.log(`${file}:${lineOf(text, m.index)}\t<${name}> ${why}`);
    }
  }
  for (const m of text.matchAll(/\bLEGACY_(OPTIONAL_MARK|LOADING_WORDS)\b/g)) {
    uses += 1;
    missing += 1;
    console.log(`${file}:${lineOf(text, m.index)}\tLEGACY_${m[1]} used by name: take the word from the area's word file`);
  }
  for (const name of CALLS) {
    for (const m of text.matchAll(new RegExp(`(?<![\\w.])${name}\\(`, "g"))) {
      const before = text.slice(Math.max(0, m.index - 9), m.index);
      if (/function\s*$/.test(before)) continue;
      uses += 1;
      const call = balanced(text, m.index + name.length, "(", ")");
      if (!/\blocale\b/.test(ownArguments(call))) {
        missing += 1;
        console.log(`${file}:${lineOf(text, m.index)}\t${name}${call.replace(/\s+/g, " ").slice(0, 70)} without locale`);
      }
    }
  }
  const imports = importRanges(text);
  for (const [name, instead] of Object.entries(CORE_CONSTANTS)) {
    for (const m of text.matchAll(new RegExp(`\\b${name}\\b`, "g"))) {
      if (imports.some(([from, to]) => m.index >= from && m.index < to)) continue;
      uses += 1;
      missing += 1;
      console.log(`${file}:${lineOf(text, m.index)}\t${name} is core's Spanish-only constant: use ${instead}`);
    }
  }
}
console.log(`uses ${uses}, without locale ${missing}`);
process.exit(missing > 0 ? 1 : 0);
