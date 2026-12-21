import copy
import unittest
from unittest.mock import patch
from pathlib import Path
import tempfile
import json
import hashlib

import deploy_settlement_candidate as deploy
import verify_settlement_candidate as verifier
from test_plan_persistent_grow import key
from test_verify_settlement_candidate import CandidateTest


class DeployTest(unittest.TestCase):
    def setUp(self):
        fixture = CandidateTest()
        fixture.setUp()
        self.token = fixture.token
        self.candidate = fixture.candidate
        self.candidate["source"] = key(48, 8)
        for i, row in enumerate(self.candidate["contracts"].values()):
            row["salt"] = ("%02x" % (i + 1)) * 32
            row["status"] = "planned"

    def test_plan_validation_and_no_public_overlap(self):
        token, ids = deploy.validate_plan(self.token, self.candidate, current=set())
        self.assertEqual(token["id"], self.token["contracts"]["grow"]["id"])
        self.assertTrue(all(row["status"] == "planned" for row in self.candidate["contracts"].values()))
        with self.assertRaises(ValueError):
            deploy.validate_plan(self.token, self.candidate, current={ids["world"]})
        changed = copy.deepcopy(self.candidate)
        changed["contracts"]["world"]["salt"] = changed["contracts"]["rules"]["salt"]
        with self.assertRaises(ValueError):
            deploy.validate_plan(self.token, changed, current=set())

    def test_constructor_order(self):
        ids = {n: row["id"] for n, row in self.candidate["contracts"].items()}
        token = self.token["contracts"]["grow"]["id"]
        values = deploy.constructor_values(ids, token, address=lambda v: ("address", v),
                                            symbol=lambda v: ("symbol", v), vector=tuple)
        self.assertEqual(values["settlement"], [("address", ids["world"]),
                         (("symbol", "TestSettlement"), ("address", token))])
        self.assertEqual(values["world"], [("address", ids["settlement"]), (("symbol", "Disabled"),),
                         ("address", ids["ranking"]), ("address", ids["rules"]), ("address", ids["commerce"])])
        self.assertEqual(values["rules"], [])

    def test_create_plan(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            request = json.loads(deploy.CORE_REQUEST.read_text())
            paths = {}
            for name in deploy.CORE:
                paths[name] = root / deploy.FILES[name]
                data = name.encode()
                paths[name].write_bytes(data)
                request["wasm"][deploy.FILES[name]] = [len(data), hashlib.sha256(data).hexdigest()]
            file = root / "request.json"
            file.write_text(json.dumps(request))
            counter = iter(range(1, 6))
            with patch.object(deploy, "CORE_REQUEST", file), patch.object(verifier, "CORE_REQUEST", file):
                result = deploy.plan(key(48, 8), self.token, paths, current=set(),
                                     predict=lambda salt: key(16, int(salt[:2], 16)),
                                     salt_factory=lambda: ("%02x" % next(counter)) * 32)
                self.assertFalse(result["activation_authorized"])
                self.assertEqual(result["settlement"], "TestSettlement")
                self.assertEqual(len(result["contracts"]), 5)
                paths["world"].write_bytes(b"wrong")
                with self.assertRaises(ValueError):
                    deploy.plan(key(48, 8), self.token, paths, current=set(),
                                predict=lambda salt: key(16, int(salt[:2], 16)),
                                salt_factory=lambda: "ab"*32)


if __name__ == "__main__":
    unittest.main()
