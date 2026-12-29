"""Fail closed unless the exact merged preview, static CI and owner approvals agree."""
import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

from build_portfolio import manifest

REPO = "Jun1188/introduce-me"
OWNER = "Jun1188"
BRANCH = "main"
ENVIRONMENT = "github-pages"


def parse_time(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def owner_user(user):
    return user and user.get("login", "").casefold() == OWNER.casefold() and user.get("type") == "User"


def require_settings(pages, environment, policies):
    if pages.get("build_type") != "workflow":
        raise ValueError("Pages source must be GitHub Actions; branch publishing bypasses the gate")
    rules = [r for r in environment.get("protection_rules", []) if r.get("type") == "required_reviewers"]
    if len(rules) != 1:
        raise ValueError("github-pages requires an owner-only native deployment reviewer")
    reviewers = rules[0].get("reviewers", [])
    if len(reviewers) != 1 or reviewers[0].get("type") != "User" or not owner_user(reviewers[0].get("reviewer")):
        raise ValueError("github-pages required reviewer must be exactly Jun1188")
    policy = environment.get("deployment_branch_policy") or {}
    if policy.get("custom_branch_policies") is not True or policy.get("protected_branches") is not False:
        raise ValueError("github-pages must use custom branch restrictions")
    if len(policies) != 1 or policies[0].get("name") != BRANCH or policies[0].get("type") != "branch":
        raise ValueError("github-pages must allow only the main branch, not tags")


def merged_pr(commit, pulls):
    candidates = [
        p for p in pulls
        if p.get("merge_commit_sha") == commit and p.get("merged_at")
        and (p.get("base") or {}).get("ref") == BRANCH
        and ((p.get("base") or {}).get("repo") or {}).get("full_name", "").casefold() == REPO.casefold()
        and ((p.get("head") or {}).get("repo") or {}).get("full_name", "").casefold() == REPO.casefold()
    ]
    if len(candidates) != 1:
        raise ValueError("The main revision must be exactly one merged PR in the portfolio repo")
    return candidates[0]


def latest_success(runs, head, workflow):
    matching = [
        run for run in runs
        if run.get("head_sha") == head and run.get("event") == "pull_request"
        and run.get("path", "").split("@")[0] == f".github/workflows/{workflow}"
    ]
    latest = max(matching, key=lambda r: (r["run_number"], r["run_attempt"]), default=None)
    if not latest or latest.get("status") != "completed" or latest.get("conclusion") != "success":
        raise ValueError(f"No successful latest exact-head PR check: {workflow}")
    return latest


def valid_preview_url(line):
    if not line.startswith("Preview URL: "):
        return False
    u = urlsplit(line.removeprefix("Preview URL: "))
    # A stable deployment URL, never a secret sharing/bypass token.
    return (u.scheme == "https" and u.netloc == u.hostname and bool(u.hostname)
            and bool(re.fullmatch(r"[a-z0-9][a-z0-9-]*-[a-z0-9]{6,}-[a-z0-9-]+\.vercel\.app", u.hostname))
            and u.path in ("", "/") and not u.query)


def require_owner_marker(pr, preview_run, static_run, comments):
    head = pr["head"]["sha"]
    after = max(parse_time(preview_run["updated_at"]), parse_time(static_run["updated_at"]))
    merged = parse_time(pr["merged_at"])
    for c in comments:
        lines = c.get("body", "").strip().splitlines()
        if (owner_user(c.get("user")) and len(lines) == 2
                and lines[0] == "Preview 승인: " + head and valid_preview_url(lines[1])
                and after <= parse_time(c["created_at"]) <= merged):
            return c["id"]
    raise ValueError("Owner must approve the protected preview for this exact SHA after Preview/CI and before merge")


def require_native_approval(approvals, commit):
    marker = "Release 승인: " + commit
    matching = [
        r for r in approvals
        if r.get("state") == "approved" and owner_user(r.get("user"))
        and r.get("comment", "").strip() == marker
        and any(e.get("name") == ENVIRONMENT for e in r.get("environments", []))
    ]
    if not matching:
        raise ValueError("No exact-commit native github-pages review from Jun1188; approval or admin bypass is insufficient")


def compare_candidate(candidate_dir, release_dir, head):
    candidate = json.loads((candidate_dir / "preview-manifest.json").read_text())
    if candidate.get("head") != head:
        raise ValueError("Preview manifest SHA does not match PR head")
    candidate_files = candidate.get("files")
    if candidate_files != manifest(candidate_dir / "site") or candidate_files != manifest(release_dir):
        raise ValueError("Release bytes differ from the approved Preview candidate")
    print(f"Preview and Release match: {len(candidate_files)} SHA256 digests")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--native", action="store_true")
    ap.add_argument("--probe-pr", action="store_true")
    ap.add_argument("--candidate", type=Path)
    ap.add_argument("--release", type=Path)
    ap.add_argument("--head")
    args = ap.parse_args()
    if args.candidate or args.release or args.head:
        if not (args.candidate and args.release and args.head):
            raise ValueError("candidate, release and head must be supplied together")
        compare_candidate(args.candidate, args.release, args.head)
        return

    if os.environ["GITHUB_REPOSITORY"].casefold() != REPO.casefold():
        raise ValueError("Only introduce-me can release")
    if not args.probe_pr and os.environ["GITHUB_REF"] != "refs/heads/main":
        raise ValueError("Only introduce-me main can release")
    commit = os.environ["GITHUB_SHA"]
    api = os.environ["GITHUB_API_URL"] + "/repos/" + REPO
    headers = {"Authorization": "Bearer " + os.environ["GH_TOKEN"],
               "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"}

    def get(path):
        with urlopen(Request(api + path, headers=headers), timeout=30) as response:
            return json.load(response)

    require_settings(get("/pages"), get("/environments/github-pages"),
                     get("/environments/github-pages/deployment-branch-policies?per_page=100")["branch_policies"])
    if args.probe_pr:
        if os.environ.get("GITHUB_EVENT_NAME") != "pull_request":
            raise ValueError("Settings probe is only for a PR workflow")
        event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
        pr = get(f"/pulls/{event['number']}")
        try:
            merged_pr(pr["head"]["sha"], [pr])
        except ValueError:
            print("Expected rejection: the live unmerged PR cannot release")
        else:
            raise ValueError("An open PR unexpectedly passed the merged-revision guard")
        try:
            require_native_approval(get(f"/actions/runs/{os.environ['GITHUB_RUN_ID']}/approvals"), commit)
        except ValueError:
            print("Expected rejection: no native owner deployment approval on this PR run")
        else:
            raise ValueError("A PR run unexpectedly has a native Release approval")
        print("Live settings verified: Actions Pages source, owner reviewer, main-only branch policy; PR cannot release")
        return
    if get("/git/ref/heads/main")["object"]["sha"] != commit:
        raise ValueError("Refusing to deploy a stale main commit")
    pr_summary = merged_pr(commit, get(f"/commits/{commit}/pulls?per_page=100"))
    pr = get(f"/pulls/{pr_summary['number']}")
    merged_pr(commit, [pr])
    head = pr["head"]["sha"]
    if get(f"/git/commits/{head}")["tree"]["sha"] != get(f"/git/commits/{commit}")["tree"]["sha"]:
        raise ValueError("Merged tree differs from the reviewed PR head (rebase or re-approve the new head)")
    if subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip() != commit:
        raise ValueError("Release checkout does not match the current main revision")
    q = urlencode({"event": "pull_request", "head_sha": head, "per_page": 100})
    runs = lambda workflow: get(f"/actions/workflows/{workflow}/runs?{q}")["workflow_runs"]
    static = latest_success(runs("verify.yml"), head, "verify.yml")
    preview = latest_success(runs("preview-candidate.yml"), head, "preview-candidate.yml")
    approval = require_owner_marker(pr, preview, static, get(f"/issues/{pr['number']}/comments?per_page=100"))
    artifact = [a for a in get(f"/actions/runs/{preview['id']}/artifacts?per_page=100")["artifacts"]
                if a.get("name") == f"portfolio-preview-candidate-{head}" and not a.get("expired")]
    if len(artifact) != 1:
        raise ValueError("Approved preview candidate artifact is absent or expired")
    if args.native:
        require_native_approval(get(f"/actions/runs/{os.environ['GITHUB_RUN_ID']}/approvals"), commit)
    else:
        with open(os.environ["GITHUB_OUTPUT"], "a") as outputs:
            outputs.write(f"head={head}\npreview_run={preview['id']}\n")
    print(f"Release gate: PR #{pr['number']}, reviewed head {head}, owner marker #{approval}, CI #{static['id']}, Preview #{preview['id']}")


if __name__ == "__main__":
    main()
