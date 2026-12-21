"""Offline planner checks: no RPC, wallet secrets, or signed transactions."""
import base64
import binascii
import hashlib
import json
from pathlib import Path
import struct
import tempfile
import unittest
from unittest.mock import patch

import plan_persistent_grow as planner


def key(version, byte):
    payload = bytes([version]) + bytes([byte]) * 32
    return base64.b32encode(payload + struct.pack("<H", binascii.crc_hqx(payload, 0))).decode()


class PlannerTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.wasm = self.root / "grow.wasm"
        self.wasm.write_bytes(b"reviewed-test-artifact")
        request = self.root / "request.json"
        request.write_text(json.dumps({"build_run": 1, "build_commit": "a"*40,
            "artifact_id": 2, "artifact_digest": "sha256:"+"b"*64,
            "wasm": {"bytes": self.wasm.stat().st_size,
                     "sha256": hashlib.sha256(self.wasm.read_bytes()).hexdigest()}}))
        patcher = patch.object(planner, "REQUEST", request)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.options = dict(now=1000, address=lambda alias: key(48, 1 if alias == "owner" else 2),
                            predict=lambda alias, salt: key(16, 3), salt_factory=lambda: "a"*64)

    def plan(self, source="owner", registrar="registrar", launch=2000, **kwargs):
        return planner.make_plan(source, registrar, launch, self.wasm, **(self.options | kwargs))

    def test_valid_plan(self):
        result = self.plan()
        self.assertFalse(result["activation_authorized"])
        self.assertFalse(result["disposable_authorities"])
        self.assertEqual(result["contracts"]["grow"]["status"], "planned")
        self.assertEqual(result["contracts"]["grow"]["constructor"]["registrar"], key(48, 2))
        self.assertEqual(result["source"], key(48, 1))

    def test_reject_unsafe_identities(self):
        for alias in ["gh-tgrow-proof-controller", "disposable", key(48, 1), "S"+"A"*55]:
            with self.subTest(alias=alias), self.assertRaises(ValueError):
                self.plan(source=alias)
        with self.assertRaises(ValueError):
            self.plan(registrar="owner")
        with self.assertRaises(ValueError):
            self.plan(address=lambda _: key(48, 1))
        with self.assertRaises(ValueError):
            self.plan(predict=lambda *_: planner.DISPOSABLE_TOKEN)

    def test_reject_bad_launch_artifact_and_salt(self):
        with self.assertRaises(ValueError):
            self.plan(launch=1599)
        with self.assertRaises(ValueError):
            self.plan(salt_factory=lambda: "invalid")
        self.wasm.write_bytes(b"other")
        with self.assertRaises(ValueError):
            self.plan()

    def test_manifest_is_create_only(self):
        path = self.root / "manifest.json"
        original = self.plan()
        planner.write_new(path, original)
        with self.assertRaises(FileExistsError):
            planner.write_new(path, {"replacement": True})
        self.assertEqual(json.loads(path.read_text()), original)


if __name__ == "__main__":
    unittest.main()
