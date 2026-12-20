// Runs two versions of the build script without starting any agent and
// compares the prompt each package would get. A finished package's saved
// report stands in for its agent; a package with no saved report gets an
// empty "done" report.
//
//   TODAY='20 December 2026' node dry.cjs <old-script> <new-script> [results-dir]
//
// TODAY is the `today` the run is launched with (default: 17 December 2026,
// the old run's). A prompt holds the line "Today is ...", so a run must be
// resumed with the same `today` it was launched with.
//
// SAME: the package gets the very same prompt. NEW: only the new script runs
// it. DIFF: the prompt changed, which a finished package must never see while
// a run is resumed (the resume cache is matched on the prompt).
// The digits after a package are the late ruling texts its prompt holds, one
// digit per entry of FLAGS; add the new ruling's opening words to FLAGS each
// time you add a LATE text to the script.
const fs = require("node:fs");
const crypto = require("node:crypto");

const [oldPath, newPath, results = "/root/yuntera-audit/stage2-app/build-results"] =
  process.argv.slice(2);
const FLAGS = [
  "RULINGS MADE AFTER THE JOB STARTED",
  "R39 (made after K1A",
  "R40 (made after K1B and P1",
  "R41 (made after P4 and P2",
  "R42 (made after P3 and K3",
  "R43 (made after P5 and J1",
  "R44 (made after J2",
  "R45 (made after INT",
  "R46 (made on 20 December 2026",
];

async function run(path) {
  const src = fs.readFileSync(path, "utf8").replace(/^export const meta/m, "const meta");
  const prompts = {};
  const saved = (id) => {
    try {
      return JSON.parse(fs.readFileSync(`${results}/${id}.json`, "utf8"));
    } catch {
      return null;
    }
  };
  const agent = async (prompt, opts) => {
    const id = opts.label.split(":")[1];
    prompts[id] = prompt;
    return (
      saved(id) || {
        id, status: "done", stoppedWhy: "", branch: `s2app/${id}`, head: "fffffff", worktree: "",
        base: "", resumedEarlierAttempt: "", commits: [], filesChanged: [], outsideOwnership: [],
        checks: [], ratchet: "", testIds: [], kitGaps: [], englishMissing: [], statusParagraph: "",
        notVerified: [], needsRuling: [], summary: "", findings: [], verdict: "",
      }
    );
  };
  const parallel = async (thunks) => Promise.all(thunks.map((t) => t()));
  const fn = new Function("agent", "parallel", "pipeline", "phase", "log", "args", "budget",
    `return (async () => { ${src} })()`);
  const out = await fn(agent, parallel, null, () => {}, () => {},
    { base: "a56b28a124499b9ee10e0465e36e381ceeabdff3", today: process.env.TODAY || "17 December 2026" }, { total: null });
  return { prompts, out };
}

(async () => {
  const a = await run(oldPath);
  const b = await run(newPath);
  const h = (s) => crypto.createHash("sha256").update(s).digest("hex").slice(0, 10);
  for (const id of new Set([...Object.keys(a.prompts), ...Object.keys(b.prompts)])) {
    const pa = a.prompts[id];
    const pb = b.prompts[id];
    const flags = pb ? FLAGS.map((t) => (pb.includes(t) ? 1 : 0)).join("") : "-";
    const verdict = !pb ? "only in old" : !pa ? "NEW" : pa === pb ? "SAME" : "DIFF";
    console.log(id, flags, "old", pa ? h(pa) : "-", "new", h(pb ?? ""), verdict);
  }
  console.log("old stopped:", a.out.stopped, "| new stopped:", b.out.stopped);
})();
