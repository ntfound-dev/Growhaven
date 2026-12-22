import tempfile
import time
import unittest
from pathlib import Path
from types import SimpleNamespace
from stellar_sdk import Keypair, StrKey, scval, xdr
from session_xdr import NETWORK
from sponsor_budget import BudgetJournal, Denied
from sponsor_registry import AccountBinding, VerifiedRegistry, HASHES, key, tag, instance_key


class RegistryTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.journal = BudgetJournal(Path(tmp.name)/"registry.sqlite",1000)
        self.owner = Keypair.random().public_key
        self.account,self.policy,self.verifier = [StrKey.encode_contract(bytes([n])*32) for n in (1,2,3)]
        self.public = Keypair.random().raw_public_key()
        self.closed = int(time.time())
        self.bad_hash = False
        self.remaining = 2
        self.mismatch = False
        self.ttl = 200
        self.missing_grant = False
        self.active_rule = 1
        self.registry = VerifiedRegistry(self,self.journal,{self.account:AccountBinding(self.owner,self.policy,self.verifier)})

    def get_network(self):
        return SimpleNamespace(passphrase=NETWORK)

    def get_latest_ledger(self):
        return SimpleNamespace(sequence=100,close_time=self.closed)

    def get_ledger_entries(self, keys):
        def sm(pairs):
            return xdr.SCMap([xdr.SCMapEntry(k,v) for k,v in pairs])
        def inst(kind, storage=None):
            digest = "00"*32 if self.bad_hash and kind=="account" else HASHES[kind]
            return xdr.SCVal(xdr.SCValType.SCV_CONTRACT_INSTANCE,instance=xdr.SCContractInstance(
                xdr.ContractExecutable(xdr.ContractExecutableType.CONTRACT_EXECUTABLE_WASM,wasm_hash=xdr.Hash(bytes.fromhex(digest))),storage))
        config = scval.to_map({scval.to_symbol(k):scval.to_address(v) for k,v in
            (("owner",Keypair.random().public_key if self.mismatch else self.owner),("policy",self.policy),("verifier",self.verifier))})
        grant = scval.to_map({scval.to_symbol("expires"):scval.to_uint64(self.closed+600),
            scval.to_symbol("remaining"):scval.to_uint32(self.remaining),
            scval.to_symbol("signer"):scval.to_vec([scval.to_symbol("External"),scval.to_address(self.verifier),scval.to_bytes(self.public)])})
        rows = [(instance_key(self.account),inst("account",sm([(tag("Active"),scval.to_uint32(self.active_rule)),(tag("Config"),config)]))),
            (instance_key(self.policy),inst("policy")),(instance_key(self.verifier),inst("verifier")),
            (key(self.policy,scval.to_vec([scval.to_symbol("Grant"),scval.to_address(self.account),scval.to_uint32(self.active_rule)])),grant)]
        result=[]
        for k,v in rows:
            if k not in keys or (self.missing_grant and k==rows[-1][0]): continue
            d=k.contract_data
            data=xdr.LedgerEntryData(xdr.LedgerEntryType.CONTRACT_DATA,contract_data=xdr.ContractDataEntry(
                xdr.ExtensionPoint(0),d.contract,d.key,d.durability,v))
            result.append(SimpleNamespace(key=k.to_xdr(),xdr=data.to_xdr(),live_until_ledger=self.ttl))
        return SimpleNamespace(entries=result,latest_ledger=100)

    def test_enrollment_is_idempotent_not_resettable(self):
        grant=self.registry.enroll(self.account,100,300)
        self.assertEqual(grant.public,self.public)
        self.assertTrue(self.registry.owns_session(self.account,grant.session_id()))
        self.journal.reserve(grant.session_id(),"a"*64,"b"*64,100,self.closed)
        self.registry.enroll(self.account,100,300)
        self.assertEqual(self.journal.spent(grant.session_id()),100)
        with self.assertRaises(Denied):self.registry.enroll(self.account,100,400)

    def test_reject_wrong_hash_owner_and_quota(self):
        self.bad_hash=True
        with self.assertRaises(Denied):self.registry(self.account)
        self.bad_hash=False
        self.mismatch=True
        with self.assertRaises(Denied):self.registry(self.account)
        self.mismatch=False
        self.remaining=0
        with self.assertRaises(Denied):self.registry(self.account)
        with self.assertRaises(Denied):self.registry(self.verifier)

    def test_archive_boundary_and_recovery_do_not_reset_budget(self):
        grant=self.registry.enroll(self.account,100,300)
        self.journal.reserve(grant.session_id(),"a"*64,"b"*64,100,self.closed)
        for ttl in (None,99,100,129):
            self.ttl=ttl
            with self.subTest(ttl=ttl), self.assertRaises(Denied):
                self.registry.enroll(self.account,100,300)
        self.ttl=130
        self.missing_grant=True
        with self.assertRaises(Denied):
            self.registry.enroll(self.account,100,300)
        self.missing_grant=False
        # A restored snapshot preserves rule identity and existing budget.
        recovered=self.registry.enroll(self.account,100,300)
        self.assertEqual(recovered.session_id(),grant.session_id())
        self.assertEqual(self.journal.spent(grant.session_id()),100)
        with self.assertRaises(Denied):
            self.journal.reserve(grant.session_id(),"a"*64,"c"*64,100,self.closed)
        self.active_rule=2
        replacement=self.registry.enroll(self.account,100,300)
        self.assertNotEqual(replacement.session_id(),grant.session_id())
        self.assertEqual(self.journal.spent(grant.session_id()),100)


if __name__=="__main__":unittest.main()
