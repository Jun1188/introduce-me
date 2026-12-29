"""Regression cases for exact-commit owner approval, Pages settings, and release bytes."""
from copy import deepcopy
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from build_portfolio import build, manifest
from verify_portfolio_release import (
    compare_candidate, latest_success, merged_pr, require_native_approval, require_owner_marker, require_settings,
)

HEAD = "a" * 40
MERGE = "b" * 40
OWNER = {"login": "Jun1188", "type": "User"}
REPO = {"full_name": "Jun1188/introduce-me"}
PR = {"number": 40, "merge_commit_sha": MERGE, "merged_at": "2026-12-30T01:00:00Z",
      "head": {"sha": HEAD, "repo": REPO}, "base": {"ref": "main", "repo": REPO}}
RUN = {"id": 101, "path": ".github/workflows/preview-candidate.yml", "head_sha": HEAD,
       "event": "pull_request", "run_number": 1, "run_attempt": 1, "status": "completed",
       "conclusion": "success", "updated_at": "2026-12-29T20:00:00Z"}
STATIC = dict(RUN, id=102, path=".github/workflows/verify.yml")
COMMENT = {"id": 15, "user": OWNER, "created_at": "2026-12-29T21:00:00Z",
           "body": f"Preview 승인: {HEAD}\nPreview URL: https://idiots-event-admin-jun1188-f0y7og6xo-jun1188.vercel.app"}
NATIVE = {"state": "approved", "user": OWNER, "comment": f"Release 승인: {MERGE}",
          "environments": [{"name": "github-pages"}]}
PAGES = {"build_type": "workflow"}
ENV = {"protection_rules": [{"type": "required_reviewers", "reviewers": [{"type": "User", "reviewer": OWNER}]}],
       "deployment_branch_policy": {"custom_branch_policies": True, "protected_branches": False}}
POLICIES = [{"name": "main", "type": "branch"}]


class GateTests(unittest.TestCase):
    def test_happy_path(self):
        require_settings(PAGES, ENV, POLICIES)
        self.assertEqual(merged_pr(MERGE, [PR]), PR)
        self.assertEqual(latest_success([RUN], HEAD, "preview-candidate.yml"), RUN)
        self.assertEqual(require_owner_marker(PR, RUN, STATIC, [COMMENT]), COMMENT["id"])
        require_native_approval([NATIVE], MERGE)

    def test_branch_publishing_rejected(self):
        with self.assertRaises(ValueError):
            require_settings({"build_type": "legacy"}, ENV, POLICIES)

    def test_missing_reviewers_or_extra_reviewers_rejected(self):
        extra = deepcopy(ENV)
        extra["protection_rules"][0]["reviewers"].append({"type": "User", "reviewer": {"login": "other", "type": "User"}})
        for candidate in [{}, extra]:
            with self.subTest(candidate=candidate), self.assertRaises(ValueError):
                require_settings(PAGES, candidate, POLICIES)

    def test_loose_branch_rules_rejected(self):
        for candidate in [[], [{"name": "*", "type": "branch"}], [{"name": "main", "type": "tag"}]]:
            with self.subTest(candidate=candidate), self.assertRaises(ValueError):
                require_settings(PAGES, ENV, candidate)

    def test_direct_unreviewed_main_rejected(self):
        for candidate in [[], [dict(PR, merge_commit_sha=HEAD)], [dict(PR, merged_at=None)], [PR, PR]]:
            with self.subTest(candidate=candidate), self.assertRaises(ValueError):
                merged_pr(MERGE, candidate)

    def test_untrusted_or_nonexact_ci_rejected(self):
        for candidate in [[], [dict(RUN, path=".github/workflows/other.yml")],
                          [dict(RUN, event="push")], [dict(RUN, head_sha=MERGE)],
                          [RUN, dict(RUN, run_attempt=2, conclusion="failure")],
                          [RUN, dict(RUN, run_attempt=2, status="in_progress")]]:
            with self.subTest(candidate=candidate), self.assertRaises(ValueError):
                latest_success(candidate, HEAD, "preview-candidate.yml")

    def test_owner_marker_missing_wrong_or_early_rejected(self):
        wrong_sha = COMMENT["body"].replace(HEAD, MERGE)
        wrong_url = COMMENT["body"].replace("vercel.app", "example.com")
        leaked_bypass = COMMENT["body"] + "?x-vercel-protection-bypass=token"
        for candidate in [[], [dict(COMMENT, user={"login": "not_owner","type": "User"})],
                          [dict(COMMENT, body=wrong_sha)], [dict(COMMENT, body=wrong_url)],
                          [dict(COMMENT, body=leaked_bypass)],
                          [dict(COMMENT, created_at="2026-12-29T19:59:00Z")],
                          [dict(COMMENT, created_at="2026-12-30T01:00:01Z")]]:
            with self.subTest(candidate=candidate), self.assertRaises(ValueError):
                require_owner_marker(PR, RUN, STATIC, candidate)

    def test_native_owner_review_cannot_be_skipped(self):
        for candidate in [[], [dict(NATIVE, comment="Ship it")], [dict(NATIVE, comment=f"Release 승인: {HEAD}")],
                          [dict(NATIVE, state="rejected")],
                          [dict(NATIVE, user={"login": "other", "type": "User"})],
                          [dict(NATIVE, environments=[{"name": "preview"}])]]:
            with self.subTest(candidate=candidate), self.assertRaises(ValueError):
                require_native_approval(candidate, MERGE)

    def test_exact_preview_bytes(self):
        with TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            candidate = tmp / "candidate"
            candidate.mkdir()
            site, release = candidate / "site", tmp / "release"
            site.mkdir(); release.mkdir()
            (site / "index.html").write_text("reviewed")
            (release / "index.html").write_text("reviewed")
            (candidate / "preview-manifest.json").write_text(json.dumps({"head": HEAD, "files": manifest(site)}))
            compare_candidate(candidate, release, HEAD)
            with self.assertRaises(ValueError):
                compare_candidate(candidate, release, MERGE)
            (release / "index.html").write_text("not reviewed")
            with self.assertRaises(ValueError):
                compare_candidate(candidate, release, HEAD)


if __name__ == "__main__":
    unittest.main()
