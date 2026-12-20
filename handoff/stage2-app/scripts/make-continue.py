#!/usr/bin/env python3
"""Write a workflow script that continues the phone app build in a NEW session.

A workflow run can be resumed only in the session that started it. In a new
session, this turns the build script into one that starts at a later wave and
already holds the reports of every earlier package, so each later package gets
the same prompt it would have got in the first run.

    python3 make-continue.py <script> <results-dir> <first-wave-to-run> <out>

<script> is s2app-build.js, or a continue script this tool made before (with
every edit made to it since): then only its start and its saved reports
change. <first-wave-to-run> is the index in WAVES: 8 is P6, 9 is Z, 10 is V1A
beside V1B. Every package in the waves before it must have
<results-dir>/<ID>.json. Check the result with dry.cjs before you run it.
"""
import json
import re
import sys

src_path, results_dir, start_wave, out_path = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
src = open(src_path, encoding="utf-8").read()

BUILD_NAME = "  name: 'yuntera-stage2-app-build',"
CONTINUE_NAME = "  name: 'yuntera-stage2-app-continue',"


def replace_once(text, old, new):
    if text.count(old) != 1:
        sys.exit(f"expected exactly one {old[:70]!r} in the script, found {text.count(old)}")
    return text.replace(old, new)


def replace_line_once(text, pattern, new):
    rx = re.compile(pattern, re.M)
    if len(rx.findall(text)) != 1:
        sys.exit(f"expected exactly one line matching {pattern!r} in the script")
    # A function as the replacement keeps backslashes in the JSON as they are.
    return rx.sub(lambda _m: new, text)


block = re.search(r"\nconst WAVES = \[\n(.*?)\n\]\n", src, re.S)
if not block:
    sys.exit("WAVES not found")
waves = [re.findall(r"id: '([A-Za-z0-9]+)'", line) for line in block.group(1).split("\n") if line.strip().startswith("[")]
if not 0 < start_wave < len(waves):
    sys.exit(f"the first wave must be between 1 and {len(waves) - 1}")
done = [pkg for wave in waves[:start_wave] for pkg in wave]

saved = {}
for pkg in done:
    try:
        with open(f"{results_dir}/{pkg}.json", encoding="utf-8") as f:
            saved[pkg] = json.load(f)
    except FileNotFoundError:
        sys.exit(f"no saved report for {pkg} in {results_dir}")
saved_line = f"const SAVED = {json.dumps(saved, ensure_ascii=False)}"

if CONTINUE_NAME in src:
    out = replace_line_once(src, r"^const START_WAVE = \d+$", f"const START_WAVE = {start_wave}")
    out = replace_line_once(out, r"^const SAVED = .*$", saved_line)
else:
    out = replace_once(src, BUILD_NAME, CONTINUE_NAME)
    out = replace_once(
        out,
        "\nconst BOOK = ",
        f"\n// Continues in a new session: waves before START_WAVE are done, their reports are in SAVED.\n"
        f"const START_WAVE = {start_wave}\n"
        f"{saved_line}\n"
        "\nconst BOOK = ",
    )
    out = replace_once(out, "const reports = {}\n", "const reports = Object.assign({}, SAVED)\n")
    out = replace_once(out, "for (let w = 0; w < WAVES.length", "for (let w = START_WAVE; w < WAVES.length")

with open(out_path, "w", encoding="utf-8") as f:
    f.write(out)
print(f"wrote {out_path}: starts at wave {start_wave} ({', '.join(waves[start_wave])}); saved reports: {', '.join(done)}")
