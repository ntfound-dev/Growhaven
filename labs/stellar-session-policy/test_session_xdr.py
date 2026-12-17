import unittest
from stellar_sdk import Account, Address, Keypair, StrKey, TransactionBuilder, scval, xdr
from stellar_sdk.auth import authorize_invocation
from session_xdr import (NETWORK, WORLD, V2, Denied, call_args, sign_session,
                         verify_session, validate_envelope)


class XdrTests(unittest.TestCase):
    def setUp(self):
        self.account = StrKey.encode_contract(bytes([7])*32)
        self.verifier = StrKey.encode_contract(bytes([8])*32)
        self.sponsor = Keypair.random().public_key
        self.key = Keypair.random()
        self.public = self.key.raw_public_key()
        self.rule = 1

    def builder(self, args, auth=None, fee=100):
        return (TransactionBuilder(Account(self.sponsor, 1), NETWORK, base_fee=fee)
                .append_invoke_contract_function_op(WORLD, "execute", args, auth=auth)
                .set_timeout(120))

    def entry(self, action="Rest"):
        args = call_args(self.account, action)
        call = self.builder(args).build().transaction.operations[0].host_function.invoke_contract
        invocation = xdr.SorobanAuthorizedInvocation(
            xdr.SorobanAuthorizedFunction(
                xdr.SorobanAuthorizedFunctionType.SOROBAN_AUTHORIZED_FUNCTION_TYPE_CONTRACT_FN,
                contract_fn=call), [])
        unsigned = authorize_invocation(lambda _: scval.to_void(), self.account, 110,
                                        invocation, NETWORK, credentials_type=V2)
        return sign_session(unsigned, self.account, self.verifier, self.rule, self.key, 100, 110)

    def test_signed_envelope_fee_and_hash(self):
        entry = self.entry()
        tx = self.builder(call_args(self.account, "Rest"), [entry], 123).build()
        _, intent, body, fee = validate_envelope(tx.to_xdr(), self.account, self.verifier,
                                                self.rule, self.public, self.sponsor, 100)
        self.assertEqual(fee, 123)
        self.assertEqual(body, tx.hash_hex())
        self.assertEqual(len(intent), 64)

    def test_wrong_key_rule_and_expiry(self):
        entry = self.entry()
        for rule, public, latest in [(2,self.public,100),(1,Keypair.random().raw_public_key(),100),(1,self.public,111)]:
            with self.assertRaises(Denied):
                verify_session(entry, self.account, self.verifier, rule, public, latest)

    def test_tampered_operation(self):
        entry = self.entry()
        for args in [call_args(self.account,"Sleep"), [scval.to_address(self.account),scval.to_uint32(513),scval.to_vec([])]]:
            tx = self.builder(args,[entry]).build()
            with self.assertRaises(Denied):
                validate_envelope(tx.to_xdr(),self.account,self.verifier,self.rule,self.public,self.sponsor,100)

    def test_fee_change_preserves_intent_but_not_body(self):
        entry = self.entry()
        a = self.builder(call_args(self.account,"Rest"),[entry],100).build()
        b = self.builder(call_args(self.account,"Rest"),[entry],200).build()
        def inspect(tx):
            return validate_envelope(tx.to_xdr(),self.account,self.verifier,self.rule,self.public,self.sponsor,100)
        _, i1, h1, f1 = inspect(a)
        _, i2, h2, f2 = inspect(b)
        self.assertEqual(i1,i2)
        self.assertNotEqual(h1,h2)
        self.assertEqual((f1,f2),(100,200))

    def test_wrong_sponsor_and_invalid_xdr(self):
        tx = self.builder(call_args(self.account,"Rest"),[self.entry()]).build()
        for encoded, source in [(tx.to_xdr(),Keypair.random().public_key),("invalid",self.sponsor)]:
            with self.assertRaises(Denied):
                validate_envelope(encoded,self.account,self.verifier,self.rule,self.public,source,100)


if __name__ == "__main__":
    unittest.main()
