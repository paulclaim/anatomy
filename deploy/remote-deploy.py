#!/usr/bin/env python3
"""Restricted SSH receiver for immutable static releases (Python stdlib only)."""

import argparse
from datetime import datetime, timezone
import fcntl
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shlex
import shutil
import sys
import tarfile
import tempfile
import time
import urllib.error
import urllib.request

LOCALES = ("en", "es", "hi", "zh", "ar", "pt", "fr", "de", "ja", "ru", "id", "ko")
MODELS = (
    "heart", "brain", "lungs", "liver", "kidneys", "eyeball", "intestine",
    "pancreas", "skin", "stomach", "ear", "bladder", "spleen", "spinal-cord",
    "thyroid", "gallbladder", "skeleton", "muscles",
)
MAX_ARCHIVE = 128 * 1024 * 1024
MAX_CONTENT = 512 * 1024 * 1024


def read_json(path):
    return json.loads(path.read_text())


def write_json(path, value):
    temporary = path.with_name(path.name + ".new")
    temporary.write_text(json.dumps(value, indent=2) + "\n")
    temporary.chmod(0o644)
    os.replace(temporary, path)


def switch(base, target):
    temporary = base / ".current-new"
    temporary.unlink(missing_ok=True)
    temporary.symlink_to(target, target_is_directory=True)
    os.replace(temporary, base / "current")


def unpack(archive_path, destination, sha):
    """Reject traversal, links, duplicate files and decompression bombs first."""
    with tarfile.open(archive_path, "r:gz") as archive:
        members = archive.getmembers()
        names = set()
        total = 0
        if len(members) > 10000:
            raise ValueError("too many archive members")
        for member in members:
            path = PurePosixPath(member.name)
            name = str(path)
            if (path.is_absolute() or ".." in path.parts or name in ("", ".")
                    or any(part.startswith(".") for part in path.parts)
                    or not member.isfile() or name in names):
                raise ValueError(f"unsafe archive member: {member.name}")
            names.add(name)
            total += member.size
            if total > MAX_CONTENT:
                raise ValueError("uncompressed release is too large")
        for member in members:
            target = destination / member.name
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.extractfile(member) as source, target.open("xb") as output:
                shutil.copyfileobj(source, output)
            target.chmod(0o644)
    for directory in [destination, *(p for p in destination.rglob("*") if p.is_dir())]:
        directory.chmod(0o755)
    manifest = read_json(destination / "release-manifest.json")
    version = read_json(destination / "deployment-version.json")
    if manifest["source_sha"] != sha or version["source_sha"] != sha:
        raise ValueError("release metadata does not match requested SHA")
    actual = {str(p.relative_to(destination)): hashlib.sha256(p.read_bytes()).hexdigest()
              for p in destination.rglob("*")
              if p.is_file() and p != destination / "release-manifest.json"}
    if actual != manifest["files"]:
        raise ValueError("release manifest does not match its files")
    for locale in LOCALES:
        html = (destination / f"{locale}.html").read_text()
        if f'lang="{locale}"' not in html or "Anatomy Atelier" not in html:
            raise ValueError(f"missing or invalid locale: {locale}")
    for name in MODELS:
        model = destination / "models" / f"{name}.glb"
        with model.open("rb") as source:
            if model.stat().st_size < 1000 or source.read(4) != b"glTF":
                raise ValueError(f"missing or invalid model: {name}")
    return version


def health(url, sha, timeout=20):
    """Check the files served by the web server, not just the release directory."""
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    deadline = time.monotonic() + timeout
    last_error = "health check timed out"
    while time.monotonic() < deadline:
        try:
            def fetch(path):
                request = urllib.request.Request(url.rstrip("/") + path,
                                                 headers={"Cache-Control": "no-cache"})
                with opener.open(request, timeout=3) as response:
                    if response.status != 200:
                        raise ValueError(f"unexpected status at {path}")
                    return response.read()
            if json.loads(fetch("/deployment-version.json"))["source_sha"] != sha:
                raise ValueError("served version does not match requested SHA")
            for locale in ("en", "zh"):
                if f'lang="{locale}"'.encode() not in fetch("/" + locale):
                    raise ValueError(f"served {locale} HTML is invalid")
            return
        except (OSError, ValueError, KeyError) as error:
            last_error = str(error)
            if isinstance(error, urllib.error.HTTPError):
                error.close()
            time.sleep(0.3)
    raise RuntimeError(last_error)


def deploy(config, sha, archive_hash, stream):
    base = Path(config["base_directory"])
    releases = base / "releases"
    state = base / "deploy-state"
    current = base / "current"
    if not current.is_symlink() or current.resolve().parent != releases.resolve():
        raise ValueError("current must point to an existing release in this deployment")
    with (state / "deploy.lock").open("a") as lock:
        deadline = time.monotonic() + 180
        while True:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except BlockingIOError:
                if time.monotonic() >= deadline:
                    raise RuntimeError("another deployment still holds the lock")
                time.sleep(0.2)
        previous = current.resolve()
        with tempfile.TemporaryDirectory(prefix=".incoming-", dir=releases) as temporary:
            temporary = Path(temporary)
            archive = temporary / "release.tar.gz"
            digest = hashlib.sha256()
            length = 0
            with archive.open("wb") as output:
                while chunk := stream.read(1024 * 1024):
                    length += len(chunk)
                    if length > MAX_ARCHIVE:
                        raise ValueError("archive is too large")
                    digest.update(chunk)
                    output.write(chunk)
            if digest.hexdigest() != archive_hash:
                raise ValueError("archive checksum mismatch")
            candidate = temporary / "content"
            candidate.mkdir()
            version = unpack(archive, candidate, sha)
            if version["site_url"].rstrip("/") != config["site_url"].rstrip("/"):
                raise ValueError("release was built for a different site URL")
            # A retry of the same commit may have a new build timestamp or run ID.
            release = releases / f"{sha}-{archive_hash[:12]}"
            if release.exists():
                # A failed attempt may be retried; never mutate a previous release.
                if read_json(release / "release-manifest.json") != read_json(candidate / "release-manifest.json"):
                    raise ValueError("SHA already has a different immutable build")
            else:
                candidate.rename(release)
            switched = False
            try:
                switch(base, release)
                switched = True
                health(config["health_url"], sha, config.get("health_timeout", 20))
                version.update({"released_at": datetime.now(timezone.utc).isoformat(),
                                "archive_sha256": archive_hash, "previous_release": str(previous),
                                "release_path": str(release), "health": "ok"})
                write_json(state / "version.json", version)
            except BaseException:
                if switched:
                    switch(base, previous)
                    old_sha = read_json(previous / "deployment-version.json")["source_sha"]
                    health(config["health_url"], old_sha, config.get("health_timeout", 20))
                    print(json.dumps({"status": "rolled_back", "source_sha": old_sha}), flush=True)
                raise
    return version


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, required=True)
    args = parser.parse_args()
    config = read_json(args.config)
    command = shlex.split(os.environ.get("SSH_ORIGINAL_COMMAND", ""))
    if command == ["status"]:
        version = read_json(Path(config["base_directory"]) / "deploy-state" / "version.json")
        print(json.dumps({key: version.get(key) for key in ("source_sha", "health", "released_at")}))
        return
    if (len(command) != 3 or command[0] != "deploy"
            or not re.fullmatch("[0-9a-f]{40}", command[1])
            or not re.fullmatch("[0-9a-f]{64}", command[2])):
        raise ValueError("only status or deploy <sha> <archive-sha256> is permitted")
    version = deploy(config, command[1], command[2], sys.stdin.buffer)
    print(json.dumps({key: version[key] for key in ("source_sha", "health", "released_at")}), flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Deployment failed: {error}", file=sys.stderr)
        sys.exit(1)
