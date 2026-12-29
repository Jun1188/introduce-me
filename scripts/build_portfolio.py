"""Stage only the static portfolio surface and calculate a deterministic manifest."""
import argparse
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILES = (".nojekyll", "index.html", "app.js", "style.css", "stories.js",
         "scenes.js", "tino-guide.js", "favicon.svg")
FOLDERS = ("assets", "projects", "data")
SITE_SUFFIXES = {".html", ".css", ".js", ".json", ".png", ".jpg", ".jpeg",
                 ".webp", ".gif", ".svg", ".ico", ".woff", ".woff2", ".avif", ".webm", ".mp4"}


def manifest(site):
    """Map site-relative paths to SHA256; fail on symlinks rather than follow them."""
    result = {}
    for path in sorted(site.rglob("*")):
        if path.is_symlink():
            raise ValueError(f"Symlink in site: {path}")
        if path.is_file():
            result[path.relative_to(site).as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
    return result


def build(source, destination):
    if destination.exists():
        raise ValueError(f"Destination already exists: {destination}")
    destination.mkdir(parents=True)
    for file in FILES:
        src = source / file
        if src.is_symlink() or not src.is_file():
            raise ValueError(f"Missing or unsafe site file: {src}")
        shutil.copyfile(src, destination / file)
    for folder in FOLDERS:
        src = source / folder
        if src.is_symlink() or not src.is_dir():
            raise ValueError(f"Missing or unsafe site folder: {src}")
        for path in sorted(src.rglob("*")):
            rel = path.relative_to(source)
            if path.is_symlink() or any(part.startswith(".") for part in rel.parts):
                raise ValueError(f"Unsafe path in site input: {rel}")
            if path.is_dir():
                continue
            if not path.is_file() or path.suffix.lower() not in SITE_SUFFIXES:
                raise ValueError(f"Unexpected file in site input: {rel}")
            output = destination / rel
            output.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(path, output)
    return manifest(destination)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--site", type=Path, required=True)
    ap.add_argument("--manifest", type=Path, required=True)
    ap.add_argument("--head", required=True)
    args = ap.parse_args()
    result = build(ROOT, args.site)
    args.manifest.write_text(json.dumps({"head": args.head, "files": result}, sort_keys=True, indent=2) + "\n")
    print(f"Staged {len(result)} files at {args.head}")


if __name__ == "__main__":
    main()
