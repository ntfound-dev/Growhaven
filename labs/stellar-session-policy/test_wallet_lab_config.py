"""Offline private lab configuration and restart gates; no RPC or signer."""
import copy
import sqlite3
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

from stellar_sdk import Keypair, StrKey
from serve_wallet_lab import validate_config, journal_identity, verify_binding
from sponsor_budget import BudgetJournal, Denied
from sponsor_registry import HASHES
from session_xdr import NETWORK, WORLD


class LabConfigTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.directory=Path(self.tmp.name)
        self.path=self.directory/"budget.sqlite"
        self.cfg={"schema":1,"network":NETWORK,"world":WORLD,"hashes":HASHES,
                  "owner":Keypair.random().public_key,"sponsor":Keypair.random().public_key,
                  **{name:StrKey.encode_contract(bytes([i])*32) for i,name in enumerate(("account","policy","verifier"),1)},
                  "journal":str(self.path),"global_cap":2000,"session_cap":1000,"tx_cap":100,
                  "journal_id":"a"*64,"access_sha256":"b"*64}

    def journal(self, reopen=False, cfg=None):
        cfg=cfg or self.cfg
        return BudgetJournal(self.path,cfg["global_cap"],bound_id=journal_identity(cfg),reopen=reopen)

    def test_config_rejects_changed_network_identity_and_caps(self):
        binding=validate_config(self.cfg,self.directory)
        self.assertEqual(binding.owner,self.cfg["owner"])
        for name,value in (("network","wrong"),("world","wrong"),("hashes",{}),
                           ("sponsor",self.cfg["owner"]),("account",self.cfg["policy"]),
                           ("global_cap",200_000_001),("tx_cap",0),("journal_id","bad"),
                           ("journal",str(self.directory/"other.sqlite"))):
            bad={**self.cfg,name:value}
            with self.subTest(name=name),self.assertRaises(ValueError):
                validate_config(bad,self.directory)
        with self.assertRaises(ValueError):
            verify_binding(SimpleNamespace(get_network=lambda:SimpleNamespace(passphrase="wrong")),self.cfg,binding)

    def test_bound_restart_preserves_reservations(self):
        j=self.journal()
        j.grant("1"*64,1200,100,1000)
        j.reserve("1"*64,"2"*64,"3"*64,75,100)
        recovered=self.journal(reopen=True)
        self.assertEqual(recovered.spent("1"*64),75)
        with self.assertRaises(Denied):
            recovered.reserve("1"*64,"2"*64,"4"*64,75,100)
        with self.assertRaises(Denied):
            self.journal(reopen=True,cfg={**self.cfg,"journal_id":"c"*64})
        with self.assertRaises(Denied):
            BudgetJournal(self.path,2000)
        with self.assertRaises(FileExistsError):
            self.journal()

    def test_missing_or_blank_journal_does_not_reset_budget(self):
        with self.assertRaises(Denied):
            self.journal(reopen=True)
        self.assertFalse(self.path.exists())
        self.path.touch()
        with self.assertRaises(Denied):
            self.journal(reopen=True)
        with sqlite3.connect(self.path) as db:
            self.assertEqual(db.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall(),[])

    def test_inconsistent_accounting_fails_closed(self):
        j=self.journal()
        j.grant("1"*64,1200,100,1000)
        j.reserve("1"*64,"2"*64,"3"*64,75,100)
        with sqlite3.connect(self.path) as db:
            db.execute("UPDATE budget SET spent=0")
        with self.assertRaises(Denied):
            self.journal(reopen=True)


if __name__=="__main__":
    unittest.main()
