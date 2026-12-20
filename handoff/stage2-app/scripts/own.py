# Lists the files a package changed and those outside its ownership.
#   python3 own.py <ID> <worktree> <base-commit>
import json, os, re, subprocess, sys

pid, wt, base = sys.argv[1:4]
book = os.environ.get('YUNTERA_AUDIT', '/root/yuntera-audit') + '/stage2-app/book/ownership.json'
with open(book, encoding='utf-8') as f:
    o = json.load(f)
p = [x for x in o['packages'] if x['id'] == pid][0]
pats = list(p.get('owns', [])) + list(p.get('creates', [])) + [
    (e if isinstance(e, str) else e.get('path') or e.get('file')) for e in p.get('allowedSingleEdits', [])
]


def rx(g):
    out = ''
    i = 0
    while i < len(g):
        c = g[i]
        if g[i:i + 3] == '**/':
            out += '(?:.*/)?'
            i += 3
            continue
        if g[i:i + 2] == '**':
            out += '.*'
            i += 2
            continue
        if c == '*':
            out += '[^/]*'
        elif c == '?':
            out += '[^/]'
        elif c == '{':
            j = g.index('}', i)
            out += '(?:' + '|'.join(re.escape(a) for a in g[i + 1:j].split(',')) + ')'
            i = j
        else:
            out += re.escape(c)
        i += 1
    return re.compile('^' + out + '$')


rxs = [rx(g) for g in pats if g]
raw = subprocess.check_output(
    ['git', '-c', 'core.quotePath=false', '-C', wt, 'diff', '--no-renames', '--name-only', '-z', f'{base}..HEAD']
)
files = [f for f in raw.decode('utf-8').split('\0') if f]
bad = [f for f in files if not any(r.match(f) for r in rxs)]
print(pid, 'files', len(files), 'outside', bad)
for f in files:
    print('  ', f)
