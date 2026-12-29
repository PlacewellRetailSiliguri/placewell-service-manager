#!/usr/bin/env python3
"""Release helper. Usage: python3 tools/bump_version.py 12.19
Updates the version in ONE go so nothing is forgotten:
  js/config.js      APP_VERSION (shown on Home, used by the 'new version available' bar)
  index.html        ?v= on every css/js file (so phones never mix old and new files)
  sw.js             cache name pw-shell-vNN +1
  tests/app_test.js the version label check
"""
import re, sys, datetime, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv) != 2 or not re.fullmatch(r'\d+\.\d+', sys.argv[1]):
    sys.exit('usage: bump_version.py 12.19')
v = sys.argv[1]; today = datetime.date.today().isoformat()
def edit(path, fn):
    p = root / path; t = p.read_text(); n = fn(t); p.write_text(n); return t != n
edit('js/config.js', lambda t: re.sub(r"var APP_VERSION = '[^']*';", "var APP_VERSION = 'v%s %s';" % (v, today), t, count=1))
edit('index.html', lambda t: re.sub(r'(\.(?:css|js))\?v=[0-9.]+"', r'\1?v=%s"' % v, t))
edit('sw.js', lambda t: re.sub(r"pw-shell-v(\d+)", lambda m: "pw-shell-v%d" % (int(m.group(1)) + 1), t, count=1))
edit('tests/app_test.js', lambda t: re.sub(r"/App v[0-9.]+ /", "/App v%s /" % v, t))
print('version set to v%s %s. Now: run the tests, commit and push.' % (v, today))
