#!/usr/bin/env python3
"""Package a static build and a file manifest without platform metadata."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import tarfile
from datetime import datetime, timezone
from urllib.parse import urlsplit


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=Path("out"))
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--sha", required=True)
    args = parser.parse_args()
    if not re.fullmatch(r"[0-9a-f]{40}", args.sha):
        parser.error("--sha must be a full Git commit SHA")
    site_url = os.environ["NEXT_PUBLIC_SITE_URL"]
    if urlsplit(site_url).scheme != "https" or not urlsplit(site_url).netloc:
        parser.error("NEXT_PUBLIC_SITE_URL must be an HTTPS origin")
    root = args.directory.resolve(strict=True)
    output = args.output.resolve()
    if output.is_relative_to(root):
        parser.error("the archive must be outside the build directory")
    version = {
        "source_sha": args.sha,
        "site_url": site_url,
        "built_at": datetime.now(timezone.utc).isoformat(),
        "run_id": os.environ.get("GITHUB_RUN_ID"),
        "run_attempt": os.environ.get("GITHUB_RUN_ATTEMPT"),
    }
    (root / "deployment-version.json").write_text(json.dumps(version, indent=2) + "\n")
    files = {}
    for path in sorted(root.rglob("*")):
        relative = path.relative_to(root)
        if path.is_symlink() or any(part.startswith(".") for part in relative.parts):
            raise ValueError(f"unsupported build file: {relative}")
        if path.is_file() and str(relative) != "release-manifest.json":
            files[str(relative)] = hashlib.sha256(path.read_bytes()).hexdigest()
    manifest = {"source_sha": args.sha, "files": files}
    (root / "release-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    output.parent.mkdir(parents=True, exist_ok=True)
    with tarfile.open(output, "w:gz") as archive:
        for name in [*files, "release-manifest.json"]:
            archive.add(root / name, arcname=name, recursive=False)
    print(json.dumps({"source_sha": args.sha, "files": len(files),
                      "archive_sha256": hashlib.sha256(output.read_bytes()).hexdigest()}))


if __name__ == "__main__":
    main()
