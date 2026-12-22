import tempfile
import time
import unittest
from pathlib import Path
from types import SimpleNamespace
from stellar_sdk import Account, Keypair, StrKey, TransactionBuilder, scval, xdr
from stellar_sdk.auth import authorize_invocation
from stellar_sdk.soroban_rpc import AuthMode
from session_xdr import NETWORK, WORLD, V2, call_args, sign_session
from sponsor_budget import BudgetJournal, Denied
from sponsor_engine import Grant, SponsorEngine


class Registry:
    def __init__(self, grant):
        self.grant = grant
        self.session = grant.session_id()

    def __call__(self, account):
        return self.grant

    def owns_session(self, account, session):
        return account == self.grant.account and session == self.session


class RPC:
    def __init__(self, key, journal):
        self.key, self.journal = key, journal
        self.closed = int(time.time())
        self.sends = 0
        self.mode = "ok"
        self.receipt_status = "NOT_FOUND"
        self.network = NETWORK

    def get_network(self):
        return SimpleNamespace(passphrase=self.network)

    def get_latest_ledger(self):
        return SimpleNamespace(sequence=100, close_time=self.closed)

    def load_account(self, account):
        return Account(account, 1)

    def simulate_transaction(self, tx, auth_mode):
        if auth_mode != AuthMode.ENFORCE:
            raise AssertionError("must enforce auth")
        return SimpleNamespace(error="denied" if self.mode=="reject" else None,
            restore_preamble=None, results=[1], latest_ledger=100)

    def prepare_transaction(self, tx, sim):
        return tx

    def send_transaction(self, tx):
        self.sends += 1
        assert self.journal.pending_submission(self.key.public_key)[0] == tx.hash_hex()
        assert tx.signatures
        if self.mode == "lost":
            raise OSError("lost response")
        return SimpleNamespace(hash=tx.hash_hex(),status=SimpleNamespace(value="PENDING"))

    def get_transaction(self, body):
        return SimpleNamespace(transaction_hash=body,status=SimpleNamespace(value=self.receipt_status))


class EngineTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.key, self.session_key = Keypair.random(), Keypair.random()
        self.account = StrKey.encode_contract(bytes([7])*32)
        self.verifier = StrKey.encode_contract(bytes([8])*32)
        self.journal = BudgetJournal(Path(self.temp.name)/"budget.sqlite", 1000)
        self.rpc = RPC(self.key, self.journal)
        self.grant = Grant(self.account,self.verifier,1,self.session_key.raw_public_key(),self.rpc.closed+600,2)
        self.registry = Registry(self.grant)
        self.journal.enroll_verified(self.grant.session_id(),self.account,self.grant.expires,200,500)
        self.engine = SponsorEngine(self.rpc,self.key,self.journal,self.registry)

    def entry(self, key=None):
        args = call_args(self.account,"Rest")
        tx = (TransactionBuilder(Account(self.key.public_key,1),NETWORK,base_fee=100)
              .append_invoke_contract_function_op(WORLD,"execute",args).set_timeout(60).build())
        call = tx.transaction.operations[0].host_function.invoke_contract
        invocation = xdr.SorobanAuthorizedInvocation(xdr.SorobanAuthorizedFunction(
            xdr.SorobanAuthorizedFunctionType.SOROBAN_AUTHORIZED_FUNCTION_TYPE_CONTRACT_FN,
            contract_fn=call),[])
        unsigned = authorize_invocation(lambda _:scval.to_void(),self.account,110,invocation,NETWORK,credentials_type=V2)
        return sign_session(unsigned,self.account,self.verifier,1,key or self.session_key,100,110).to_xdr()

    def test_reserve_and_confirm(self):
        entry = self.entry()
        result = self.engine.submit(self.account,entry)
        self.assertEqual(result["status"],"PENDING")
        self.assertEqual(self.journal.spent(self.grant.session_id()),100)
        with self.assertRaises(Denied): self.engine.submit(self.account,self.entry())
        self.assertEqual(self.engine.receipt(self.account)["status"],"NOT_FOUND")
        self.rpc.receipt_status = "SUCCESS"
        self.assertEqual(self.engine.receipt(self.account)["status"],"SUCCESS")
        with self.assertRaises(Denied): self.engine.submit(self.account,entry)
        self.assertEqual(self.rpc.sends,1)

    def test_remote_signing_after_reservation(self):
        key, journal, grant = self.key, self.journal, self.grant
        class Remote:
            public_key = key.public_key
            def __call__(self, tx):
                assert journal.spent(grant.session_id()) == 100
                assert journal.pending_submission(key.public_key)[0] == tx.hash_hex()
                tx.sign(key)
                return tx
        engine=SponsorEngine(self.rpc,Keypair.from_public_key(key.public_key),
                             self.journal,self.registry,envelope_signer=Remote())
        result=engine.submit(self.account,self.entry())
        self.assertEqual(result["status"],"PENDING")
        self.assertEqual(self.rpc.sends,1)

    def test_remote_signing_failure_retains_reservation(self):
        key=self.key
        class Remote:
            public_key=key.public_key
            def __call__(self, tx):
                raise Denied("remote signing failed")
        engine=SponsorEngine(self.rpc,Keypair.from_public_key(key.public_key),
                             self.journal,self.registry,envelope_signer=Remote())
        with self.assertRaises(Denied): engine.submit(self.account,self.entry())
        self.assertEqual(self.journal.spent(self.grant.session_id()),100)
        self.assertIsNotNone(self.journal.pending_submission(key.public_key))
        self.assertEqual(self.rpc.sends,0)
        with self.assertRaises(Denied): engine.submit(self.account,self.entry())

    def test_bad_key_and_simulation(self):
        with self.assertRaises(Denied): self.engine.submit(self.account,self.entry(Keypair.random()))
        self.rpc.mode = "reject"
        with self.assertRaises(Denied): self.engine.submit(self.account,self.entry())
        self.assertEqual(self.journal.spent(self.grant.session_id()),0)
        self.assertEqual(self.rpc.sends,0)

    def test_lost_response_persists_and_failed_receipt_never_refunds(self):
        self.rpc.mode = "lost"
        with self.assertRaises(OSError): self.engine.submit(self.account,self.entry())
        restarted = SponsorEngine(self.rpc,self.key,self.journal,self.registry)
        with self.assertRaises(Denied): restarted.submit(self.account,self.entry())
        with self.assertRaises(Denied): restarted.receipt(self.verifier)
        self.rpc.receipt_status = "FAILED"
        self.assertEqual(restarted.receipt(self.account)["status"],"FAILED")
        self.assertEqual(self.journal.spent(self.grant.session_id()),100)
        self.assertEqual(self.rpc.sends,1)

    def test_wrong_network_and_stale_ledger(self):
        self.rpc.network = "wrong"
        with self.assertRaises(Denied): self.engine.submit(self.account,self.entry())
        self.rpc.network = NETWORK
        self.rpc.closed -= 120
        with self.assertRaises(Denied): self.engine.submit(self.account,self.entry())
        self.assertEqual(self.rpc.sends,0)

    def test_invalid_or_unknown_grant(self):
        self.registry.grant = None
        with self.assertRaises(Denied): self.engine.submit(self.account,self.entry())
        self.assertEqual(self.rpc.sends,0)


    def test_unreserved_cancel_blocks_late_submission(self):
        import hashlib
        entry=self.entry()
        request=hashlib.sha256(xdr.SorobanAuthorizationEntry.from_xdr(entry).to_xdr_bytes()).hexdigest()
        self.assertEqual(self.engine.receipt_request(self.account,request)["status"],"UNKNOWN")
        self.assertEqual(self.engine.receipt_request(self.account,request,cancel_unsubmitted=True)["status"],"CANCELLED")
        self.assertEqual(self.engine.receipt_request(self.account,request)["status"],"CANCELLED")
        self.assertEqual(self.engine.receipt_request(self.verifier,request)["status"],"UNKNOWN")
        with self.assertRaises(Denied):self.engine.submit(self.account,entry,tracked=True)
        self.assertEqual(self.rpc.sends,0)
        self.assertEqual(self.journal.spent(self.grant.session_id()),0)

    def test_reserved_request_cannot_cancel_and_expires_only_with_full_history(self):
        result=self.engine.submit(self.account,self.entry(),tracked=True)
        request=result["request_id"]
        body=result["hash"]
        start,end=self.journal.submission_bounds(body)
        self.assertEqual(self.engine.receipt_request(self.account,request,cancel_unsubmitted=True)["status"],"NOT_FOUND")
        self.rpc.get_transaction=lambda h:SimpleNamespace(transaction_hash=h,status=SimpleNamespace(value="NOT_FOUND"),
            oldest_ledger=start+1,latest_ledger=start+100,latest_ledger_close_time=end+1)
        self.assertEqual(self.engine.receipt_request(self.account,request)["status"],"NOT_FOUND")
        self.assertIsNotNone(self.journal.pending_submission(self.key.public_key))
        self.rpc.get_transaction=lambda h:SimpleNamespace(transaction_hash=h,status=SimpleNamespace(value="NOT_FOUND"),
            oldest_ledger=start,latest_ledger=start+100,latest_ledger_close_time=end+1)
        self.assertEqual(self.engine.receipt_request(self.account,request)["status"],"EXPIRED")
        self.assertEqual(self.engine.receipt_request(self.account,request)["status"],"EXPIRED")
        self.assertIsNone(self.journal.pending_submission(self.key.public_key))
        self.assertEqual(self.journal.spent(self.grant.session_id()),100)
        self.assertEqual(self.rpc.sends,1)

    def test_sequence_change_before_reservation_does_not_charge(self):
        reads=[]
        def changed(account):
            reads.append(account)
            return Account(account,1 if len(reads)==1 else 2)
        self.rpc.load_account=changed
        with self.assertRaisesRegex(Denied,"sequence changed"):
            self.engine.submit(self.account,self.entry())
        self.assertEqual(self.journal.spent(self.grant.session_id()),0)
        self.assertEqual(self.rpc.sends,0)
        self.assertIsNone(self.journal.pending_submission(self.key.public_key))

    def test_worker_completion_during_preparation_rejects_epoch(self):
        import hashlib
        h=lambda s:hashlib.sha256(s.encode()).hexdigest()
        original=self.rpc.prepare_transaction
        def race(tx,sim):
            other=BudgetJournal(Path(self.temp.name)/"budget.sqlite",1000)
            other.reserve(self.grant.session_id(),h("other"),h("body"),50,self.rpc.closed,
                          sponsor=self.key.public_key,generation=0)
            other.finish_submission(self.key.public_key,h("body"),"SUCCESS")
            return original(tx,sim)
        self.rpc.prepare_transaction=race
        with self.assertRaisesRegex(Denied,"generation changed"):
            self.engine.submit(self.account,self.entry())
        self.assertEqual(self.journal.spent(self.grant.session_id()),50)
        self.assertEqual(self.rpc.sends,0)


if __name__ == "__main__":
    unittest.main()
