#!/usr/bin/env python3
"""Render title/link pairs for opted-in public repos, with no imported prose."""
from html import escape
from pathlib import Path
import argparse
import json
import os
import re
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
OWNER = "Jun1188"
TOPIC = "portfolio"
URL = "https://api.github.com/users/Jun1188/repos?type=owner&per_page=100&page="
START = "<!-- public-project-links:start -->"
END = "<!-- public-project-links:end -->"
LINK = "https://github.com/" + OWNER + "/"


def get_repos():
    rows = []
    for page in range(1, 11):
        req = Request(URL + str(page), headers={"Accept": "application/vnd.github+json", "User-Agent": "introduce-me-public-repo-links"})
        # Use the runner's ephemeral GitHub token to avoid anonymous IP limits.
        # This fixed public endpoint still returns public repos only; never forward
        # the authorization header to a redirect target.
        token = os.environ.get("GH_TOKEN")
        if token:
            req.add_unredirected_header("Authorization", "Bearer " + token)
        with urlopen(req, timeout=30) as response:
            batch = json.load(response)
        if not isinstance(batch, list) or len(batch) > 100:
            raise ValueError("Malformed public repository response")
        rows.extend(batch)
        if len(batch) < 100:
            return rows
    raise ValueError("Public repo list did not finish; keep the previous links")


def select_repos(rows, already_linked):
    found = {}
    for repo in rows:
        if ((repo.get("owner") or {}).get("login") != OWNER or repo.get("private") is not False
                or repo.get("visibility") != "public" or repo.get("archived") is not False
                or repo.get("fork") is not False or repo.get("disabled") is not False
                or TOPIC not in (repo.get("topics") or [])):
            continue
        name = repo.get("name")
        if not isinstance(name, str) or not re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", name) or name in (".", ".."):
            raise ValueError("Invalid GitHub repository name")
        if repo.get("full_name") != OWNER + "/" + name or repo.get("html_url") != LINK + name:
            raise ValueError("Unexpected repository identity")
        if name.casefold() in already_linked:
            continue
        found[name.casefold()] = name
    return sorted(found.values(), key=str.casefold)


def render(text, rows):
    if text.count(START) != 1 or text.count(END) != 1 or text.index(START) >= text.index(END):
        raise ValueError("Expected exactly one project link region")
    prefix, rest = text.split(START)
    _, suffix = rest.split(END)
    linked = {name.casefold() for name in re.findall(r'https://github\.com/Jun1188/([A-Za-z0-9_.-]+)(?=[/#?"])', prefix + suffix)}
    names = select_repos(rows, linked)
    items = "".join(f'<li><a href="{LINK}{escape(name)}">{escape(name)} ↗</a></li>' for name in names)
    # No placeholder/card when no opted-in new repos exist.
    body = f'<aside class="public-repo-directory"><h3>추가 공개 저장소</h3><ul>{items}</ul></aside>' if items else ""
    return prefix + START + body + END + suffix, len(names)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fixture", type=Path, help="Use a local JSON payload instead of GitHub (for tests).")
    args = ap.parse_args()
    page = ROOT / "index.html"
    rows = json.loads(args.fixture.read_text()) if args.fixture else get_repos()
    old_page = page.read_text()
    new_page, n = render(old_page, rows)
    if new_page != old_page:
        tmp = page.with_suffix(".tmp")
        tmp.write_text(new_page)
        tmp.replace(page)
    print(f"Additional opted-in public repositories: {n}")


if __name__ == "__main__":
    main()
