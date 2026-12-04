"""Check release content by value, not the cached status of a workflow."""
from hashlib import sha256
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen
import sys
import time

root = Path(__file__).resolve().parents[1]
base = 'https://jun1188.github.io/introduce-me/'
snapshot = (root / 'data/github-activity.json').read_bytes()
check_key = sha256(snapshot).hexdigest()[:16] + '-' + str(time.time_ns())
for path, data in [('data/github-activity.json', snapshot), ('', (root / 'index.html').read_bytes())]:
    req = Request(base + path + '?activity=' + check_key, headers={'Cache-Control': 'no-cache'})
    try:
        with urlopen(req, timeout=15) as response:
            observed = response.read()
    except (URLError, TimeoutError) as exc:
        sys.exit(f'Public fetch not ready ({path or "index.html"}): {exc}')
    if observed != data:
        sys.exit(f'Public content not updated yet ({path or "index.html"}).')
print('The public activity snapshot and portfolio HTML match the verified build.')
