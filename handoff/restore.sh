#!/usr/bin/env bash
# Recreates, on a new machine, the local state of the shopper phone app build
# that handoff/README.md describes. It checks everything first: if a branch or
# a file already exists and differs from the handoff, it stops and changes
# nothing. Then it restores only what is missing. A second run only confirms.
#
#   handoff/restore.sh [/absolute/path/to/your/scratchpad]
#
# 1. the work branches s2app/* from handoff/stage2-app/branches.bundle, at the
#    heads in handoff/stage2-app/heads.txt;
# 2. the job book, the rulings and the package reports in
#    /root/yuntera-audit/stage2-app, where the build script and the book
#    expect them;
# 3. the comparison's reference shot in
#    /root/yuntera-audit/design-review/carreta-final/shots (ruling R46 c);
# 4. /root/yuntera-work, where the packages make worktrees;
# 5. with a scratchpad dir: the build scripts in <dir>/wf (a workflow script
#    must be launched from the session's scratchpad).
#
# Keep handoff/ current at every stop (README section 3.3), and a later run
# on the same machine still only confirms. YUNTERA_AUDIT and YUNTERA_WORK move
# steps 2 to 4 for tests only: the prompts name /root/yuntera-audit and
# /root/yuntera-work.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO="$(git -C "$HERE" rev-parse --show-toplevel)"
H="$REPO/handoff/stage2-app"
AUDIT_ROOT="${YUNTERA_AUDIT:-/root/yuntera-audit}"
AUDIT="$AUDIT_ROOT/stage2-app"
SHOTS="$AUDIT_ROOT/design-review/carreta-final/shots"
SHOT="app-tienda-390.png"
WORK="${YUNTERA_WORK:-/root/yuntera-work}"
SCRATCH="${1:-}"
BASE="a56b28a124499b9ee10e0465e36e381ceeabdff3"
SCRIPTS="s2app-build.js s2app-continue.js make-continue.py dry.cjs own.py"

case "$SCRATCH" in "" | /*) ;; *) echo "STOP: give the scratchpad as an absolute path; nothing changed"; exit 1 ;; esac

# What a file or folder is: missing, the same as the handoff's copy, or different.
state() { # <handoff copy> <target>
  if [ ! -e "$2" ]; then echo missing
  elif diff -rq "$1" "$2" > /dev/null 2>&1; then echo same
  else echo different; fi
}

echo "Checking"
if ! git -C "$REPO" cat-file -e "$BASE^{commit}" 2> /dev/null; then
  if [ "$(git -C "$REPO" rev-parse --is-shallow-repository)" = true ]; then
    echo "STOP: commit a56b28a is missing because the clone is shallow. Run: git -C $REPO fetch --deepen=500 origin"
  else
    echo "STOP: commit a56b28a is missing. Run: git -C $REPO fetch origin claude/vigilant-edison-lh64v2"
  fi
  echo "Then run this again. Nothing changed."
  exit 1
fi
git -C "$REPO" bundle verify "$H/branches.bundle" > /dev/null 2>&1 ||
  { echo "STOP: the bundle does not verify; nothing changed"; git -C "$REPO" bundle verify "$H/branches.bundle" || true; exit 1; }
[ "$(git -C "$REPO" bundle list-heads "$H/branches.bundle" | wc -l)" -eq "$(grep -c . "$H/heads.txt")" ] ||
  { echo "STOP: the bundle and heads.txt list different branches; nothing changed"; exit 1; }
while read -r branch short; do
  [ -n "$branch" ] || continue
  in_bundle="$(git -C "$REPO" bundle list-heads "$H/branches.bundle" "refs/heads/$branch" | cut -d' ' -f1)"
  case "$in_bundle" in "$short"*) ;; *) echo "STOP: the bundle's $branch is not $short; nothing changed"; exit 1 ;; esac
  if local_head="$(git -C "$REPO" rev-parse -q --verify "refs/heads/$branch")" && [ "$local_head" != "$in_bundle" ]; then
    echo "STOP: local $branch is ${local_head:0:7}, the handoff has ${in_bundle:0:7}; nothing changed"
    exit 1
  fi
done < "$H/heads.txt"
for item in book rulings.md build-results; do
  if [ "$(state "$H/$item" "$AUDIT/$item")" = different ]; then
    echo "STOP: $AUDIT/$item differs from the handoff; nothing changed. Compare them by hand:"
    diff -rq "$H/$item" "$AUDIT/$item" | head -10 || true
    exit 1
  fi
done
if [ "$(state "$H/reference/$SHOT" "$SHOTS/$SHOT")" = different ]; then
  echo "STOP: $SHOTS/$SHOT differs from the handoff; nothing changed"
  exit 1
fi
if [ -n "$SCRATCH" ]; then
  for f in $SCRIPTS; do
    if [ "$(state "$H/scripts/$f" "$SCRATCH/wf/$f")" = different ]; then
      echo "STOP: $SCRATCH/wf/$f differs from the handoff; nothing changed"
      exit 1
    fi
  done
fi
echo "   all checks passed"

echo "1. branches"
while read -r branch short; do
  [ -n "$branch" ] || continue
  if git -C "$REPO" rev-parse -q --verify "refs/heads/$branch" > /dev/null; then
    echo "   $branch already at $short"
  else
    git -C "$REPO" fetch -q "$H/branches.bundle" "refs/heads/$branch:refs/heads/$branch"
    echo "   $branch restored at $short"
  fi
done < "$H/heads.txt"

# Copies <handoff copy> to <target> unless it is there already.
put() { # <handoff copy> <target>
  if [ "$(state "$1" "$2")" = same ]; then
    echo "   $(basename "$2") already there, the same"
  else
    mkdir -p "$(dirname "$2")"
    cp -r "$1" "$2"
    echo "   $(basename "$2") copied"
  fi
}

echo "2. job files in $AUDIT"
for item in book rulings.md build-results; do put "$H/$item" "$AUDIT/$item"; done

echo "3. reference shot in $SHOTS"
put "$H/reference/$SHOT" "$SHOTS/$SHOT"

echo "4. work folder $WORK"
mkdir -p "$WORK"

if [ -n "$SCRATCH" ]; then
  echo "5. scripts in $SCRATCH/wf"
  for f in $SCRIPTS; do put "$H/scripts/$f" "$SCRATCH/wf/$f"; done
fi

echo "done: next, handoff/README.md sections 2 and 3"
