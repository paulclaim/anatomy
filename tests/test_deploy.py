"""Exercise release isolation, validation, retries and rollback in a temp folder."""

import functools
import hashlib
import http.server
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import threading
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("receiver", ROOT / "deploy/remote-deploy.py")
receiver = importlib.util.module_from_spec(spec)
spec.loader.exec_module(receiver)


class DeploymentTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name).resolve()
        self.base = self.root / "site"
        (self.base / "releases").mkdir(parents=True)
        (self.base / "deploy-state").mkdir()
        self.previous = self.base / "releases" / ("a" * 40)
        self.write_build(self.previous, "a" * 40)
        (self.previous / "old-chunk.js").write_text("old code")
        (self.base / "current").symlink_to(self.previous, target_is_directory=True)
        self.original_state = {"source_sha": "a" * 40, "health": "ok"}
        receiver.write_json(self.base / "deploy-state/version.json", self.original_state)
        (self.base / "shared").mkdir()
        (self.base / "shared/keep.txt").write_text("persistent data")
        self.reject_sha = None
        owner = self

        class Handler(http.server.SimpleHTTPRequestHandler):
            def do_GET(self):
                if (self.path == "/deployment-version.json" and owner.reject_sha
                        and receiver.read_json(owner.base / "current/deployment-version.json")["source_sha"] == owner.reject_sha):
                    self.send_error(503)
                    return
                if self.path in ("/en", "/zh"):
                    self.path += ".html"
                super().do_GET()

            def log_message(self, *_):
                pass

        self.server = http.server.ThreadingHTTPServer(
            ("127.0.0.1", 0), functools.partial(Handler, directory=str(self.base / "current")))
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        self.config = {"base_directory": str(self.base), "site_url": "https://example.test",
                       "health_url": f"http://127.0.0.1:{self.server.server_port}",
                       "health_timeout": 0.1}

    def write_build(self, path, sha):
        path.mkdir(parents=True, exist_ok=True)
        for locale in receiver.LOCALES:
            (path / f"{locale}.html").write_text(f'<html lang="{locale}">Anatomy Atelier</html>')
        (path / "models").mkdir()
        for model in receiver.MODELS:
            (path / "models" / f"{model}.glb").write_bytes(b"glTF" + b"\0" * 1200)
        (path / "deployment-version.json").write_text(json.dumps({"source_sha": sha}))

    def bundle(self, sha="b" * 40):
        build = self.root / f"build-{len(list(self.root.glob('build-*')))}"
        self.write_build(build, sha)
        archive = build.with_suffix(".tar.gz")
        environment = {**os.environ, "NEXT_PUBLIC_SITE_URL": "https://example.test"}
        subprocess.run([sys.executable, str(ROOT / "deploy/package-release.py"),
                        "--directory", str(build), "--output", str(archive), "--sha", sha],
                       env=environment, check=True, capture_output=True)
        data = archive.read_bytes()
        return data, hashlib.sha256(data).hexdigest()

    def deploy(self, data, digest, sha="b" * 40):
        return receiver.deploy(self.config, sha, digest, io.BytesIO(data))

    def assert_unchanged(self):
        self.assertEqual((self.base / "current").resolve(), self.previous)
        self.assertEqual(receiver.read_json(self.base / "deploy-state/version.json"), self.original_state)
        self.assertEqual((self.base / "shared/keep.txt").read_text(), "persistent data")

    def test_success_isolates_files_and_preserves_previous_and_data(self):
        data, digest = self.bundle()
        result = self.deploy(data, digest)
        self.assertEqual(result["source_sha"], "b" * 40)
        self.assertEqual(result["health"], "ok")
        self.assertFalse((self.base / "current/old-chunk.js").exists())
        self.assertTrue((self.previous / "old-chunk.js").exists())
        self.assertEqual((self.base / "shared/keep.txt").read_text(), "persistent data")
        # An identical archive can be sent again without mutating its release.
        current = (self.base / "current").resolve()
        self.deploy(data, digest)
        self.assertEqual((self.base / "current").resolve(), current)

    def test_health_failure_rolls_back_and_same_sha_can_retry(self):
        data, digest = self.bundle()
        self.reject_sha = "b" * 40
        with self.assertRaises(RuntimeError):
            self.deploy(data, digest)
        self.assert_unchanged()
        self.reject_sha = None
        # A rebuilt archive for the failed commit is also allowed.
        data, digest = self.bundle()
        self.deploy(data, digest)
        self.assertEqual(receiver.read_json(self.base / "deploy-state/version.json")["source_sha"], "b" * 40)

    def test_checksum_and_sha_mismatch_leave_current_untouched(self):
        data, digest = self.bundle()
        with self.assertRaisesRegex(ValueError, "checksum"):
            self.deploy(data, "0" * 64)
        self.assert_unchanged()
        with self.assertRaisesRegex(ValueError, "requested SHA"):
            self.deploy(data, digest, "c" * 40)
        self.assert_unchanged()

    def test_archive_traversal_and_symlinks_are_rejected(self):
        for name, link in [("../escaped", False), ("safe-link", True)]:
            with self.subTest(name=name):
                stream = io.BytesIO()
                with tarfile.open(fileobj=stream, mode="w:gz") as archive:
                    member = tarfile.TarInfo(name)
                    if link:
                        member.type = tarfile.SYMTYPE
                        member.linkname = "../../outside"
                    archive.addfile(member)
                data = stream.getvalue()
                with self.assertRaisesRegex(ValueError, "unsafe archive"):
                    self.deploy(data, hashlib.sha256(data).hexdigest())
                self.assert_unchanged()

    def test_tampered_build_and_wrong_site_are_rejected(self):
        data, digest = self.bundle()
        stream = io.BytesIO()
        with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as source:
            with tarfile.open(fileobj=stream, mode="w:gz") as output:
                for member in source.getmembers():
                    payload = source.extractfile(member).read()
                    if member.name == "zh.html":
                        payload += b"tampered"
                        member.size = len(payload)
                    output.addfile(member, io.BytesIO(payload))
        modified = stream.getvalue()
        with self.assertRaisesRegex(ValueError, "manifest"):
            self.deploy(modified, hashlib.sha256(modified).hexdigest())
        self.assert_unchanged()
        self.config["site_url"] = "https://other.example.test"
        with self.assertRaisesRegex(ValueError, "different site"):
            self.deploy(data, digest)
        self.assert_unchanged()


if __name__ == "__main__":
    unittest.main()
