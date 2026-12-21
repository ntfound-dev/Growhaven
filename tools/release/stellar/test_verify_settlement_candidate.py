"""Offline verification fixtures; no actual token or network operations."""
import copy
import json
import unittest

import verify_settlement_candidate as verifier
from test_plan_persistent_grow import key


class CandidateTest(unittest.TestCase):
    def setUp(self):
        reviewed = json.loads(verifier.REQUEST.read_text())
        core = json.loads(verifier.CORE_REQUEST.read_text())
        self.token_id = key(16, 20)
        self.token = {"network": verifier.PASSPHRASE, "rpc": verifier.RPC,
            "activation_authorized": False, "disposable_authorities": False,
            "source": key(48, 1), "build_run_id": reviewed["build_run"],
            "build_commit": reviewed["build_commit"], "artifact_id": reviewed["artifact_id"],
            "artifact_digest": reviewed["artifact_digest"],
            "contracts": {"grow": {"id": self.token_id, "status": "verified",
                "sha256": reviewed["wasm"]["sha256"],
                "constructor": {"controller": key(48, 1), "registrar": key(48, 2), "launch": 2000}}}}
        self.candidate = {"network": verifier.PASSPHRASE, "rpc": verifier.RPC,
            "activation_authorized": False, "settlement": "TestSettlement", "review": "Disabled",
            "token": self.token_id, "contracts": {
                name: {"id": key(16, i+3), "status": "verified", "sha256": core["wasm"][verifier.FILES[name]][1]}
                for i, name in enumerate(verifier.CORE)}}
        ids = {name: row["id"] for name, row in self.candidate["contracts"].items()}
        self.hashes = {row["id"]: row["sha256"] for row in [self.token["contracts"]["grow"], *self.candidate["contracts"].values()]}
        token, world, vault = self.token_id, ids["world"], ids["settlement"]
        self.responses = {
            (token, "distribution_config"): self.token["contracts"]["grow"]["constructor"],
            (token, "decimals"): 6, (token, "symbol"): "TGROW",
            (token, "supply_target"): "100000000000000", (token, "total_supply"): "100000000000000",
            (vault, "conversion_enabled"): True, (vault, "treasury"): None,
            (world, "stat", "--kind", "4"): 0,
            (vault, "custody"): {"token": token, "principal": "10000000", "conversion": "1000", "balance": "10001000", "surplus": "0"},
            (vault, "state"): {"funded": "1500", "available": "1000", "paid": "500", "coin_spent": "5"},
            (token, "balance", "--account", vault): "10001000",
        }
        for selector, name in enumerate(("commerce", "rules", "ranking", "settlement"), 1):
            self.responses[(world, "contract_addr", "--kind", str(selector))] = ids[name]
        for name in ("commerce", "ranking", "settlement"):
            self.responses[(ids[name], "world")] = world
        self.vault = vault

    def verify(self, current=None):
        return verifier.verify(self.token, self.candidate, current=current or set(),
                               read=lambda *args: self.responses[args], code_hash=self.hashes.get)

    def test_valid_isolated_candidate(self):
        result = self.verify()
        self.assertTrue(result["custody_verified"])
        self.assertTrue(result["conversion_funded"])
        self.assertFalse(result["activation_authorized"])

    def test_reject_public_overlap_and_disposable(self):
        with self.assertRaises(ValueError):
            self.verify({self.vault})
        self.token["disposable_authorities"] = True
        with self.assertRaises(ValueError):
            self.verify()

    def test_reject_mismatch_and_insolvency(self):
        original = copy.deepcopy(self.responses)
        for response, bad in [
            ((self.vault, "world"), self.token_id),
            ((self.vault, "conversion_enabled"), False),
            ((self.vault, "treasury"), key(48, 9)),
            ((self.vault, "custody"), None),
            ((self.vault, "state"), {"funded": 1500, "available": 1000, "paid": 500, "coin_spent": 6}),
        ]:
            self.responses = copy.deepcopy(original)
            self.responses[response] = bad
            with self.subTest(response=response), self.assertRaises(ValueError):
                self.verify()
        self.responses = original
        self.hashes[self.vault] = None
        with self.assertRaises(ValueError):
            self.verify()

    def test_empty_reserve_not_funded(self):
        self.responses[(self.vault, "custody")] = {"token": self.token_id, "principal": 0, "conversion": 0, "balance": 0, "surplus": 0}
        self.responses[(self.vault, "state")] = {"funded": 0, "available": 0, "paid": 0, "coin_spent": 0}
        self.responses[(self.token_id, "balance", "--account", self.vault)] = 0
        self.assertFalse(self.verify()["conversion_funded"])


if __name__ == "__main__":
    unittest.main()
