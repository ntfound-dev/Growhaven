"""Offline protocol fixtures; no real Relayer, credentials or RPC."""
import io
import json
import unittest
from unittest.mock import Mock
from stellar_sdk import Account, Keypair, TransactionBuilder, StrKey, TransactionEnvelope
from session_xdr import NETWORK, WORLD, call_args
from sponsor_budget import Denied
from oz_relayer import RelayerEnvelopeSigner, verify_signed_envelope


class Response(io.BytesIO):
    status = 200


class RelayerTests(unittest.TestCase):
    def setUp(self):
        self.key = Keypair.random()
        self.actor = StrKey.encode_contract(bytes([7])*32)
        self.adapter = RelayerEnvelopeSigner(port=8080, relayer_id="lab", api_key="test-only",
                                             sponsor=self.key.public_key)
        self.adapter._opener = Mock()

    def unsigned(self, fee=100):
        return (TransactionBuilder(Account(self.key.public_key,1),NETWORK,base_fee=fee)
                .append_invoke_contract_function_op(WORLD,"execute",call_args(self.actor,"Rest"))
                .set_timeout(60).build())

    def reply(self, signed):
        self.adapter._opener.open.return_value = Response(json.dumps(
            {"success":True,"data":{"signedXdr":signed.to_xdr()}}).encode())

    def test_exact_signature(self):
        tx=self.unsigned()
        signed=TransactionEnvelope.from_xdr(tx.to_xdr(),NETWORK)
        signed.sign(self.key)
        self.reply(signed)
        result=self.adapter(tx)
        self.assertEqual(result.hash(),tx.hash())
        self.assertEqual(len(result.signatures),1)
        request=self.adapter._opener.open.call_args.args[0]
        self.assertEqual(request.full_url,"http://127.0.0.1:8080/api/v1/relayers/lab/sign-transaction")
        self.assertEqual(request.get_method(),"POST")
        self.assertEqual(json.loads(request.data),{"unsigned_xdr":tx.to_xdr()})
        self.assertEqual(request.get_header("Authorization"),"Bearer test-only")

    def test_wrong_signer_and_modified_fee(self):
        tx=self.unsigned()
        for altered,signer in ((TransactionEnvelope.from_xdr(tx.to_xdr(),NETWORK),Keypair.random()),
                               (self.unsigned(200),self.key)):
            altered.sign(signer)
            self.reply(altered)
            with self.assertRaises(Denied): self.adapter(tx)

    def test_no_signature_and_extra_signature(self):
        tx=self.unsigned()
        self.reply(tx)
        with self.assertRaises(Denied): self.adapter(tx)
        signed=TransactionEnvelope.from_xdr(tx.to_xdr(),NETWORK)
        signed.sign(self.key)
        signed.sign(Keypair.random())
        self.reply(signed)
        with self.assertRaises(Denied): self.adapter(tx)

    def test_no_retry_or_sensitive_error(self):
        self.adapter._opener.open.side_effect=OSError("secret test-only")
        with self.assertRaisesRegex(Denied,"reconcile reserved request") as ctx:
            self.adapter(self.unsigned())
        self.assertNotIn("test-only",str(ctx.exception))
        self.adapter._opener.open.assert_called_once()

    def test_ready_requires_pinned_testnet_identity(self):
        data={"id":"lab","address":self.key.public_key,"network_type":"stellar",
              "network":"testnet","paused":False,"system_disabled":False}
        self.adapter._opener.open.return_value=Response(json.dumps({"success":True,"data":data}).encode())
        self.adapter.assert_ready()
        request=self.adapter._opener.open.call_args.args[0]
        self.assertEqual(request.full_url,"http://127.0.0.1:8080/api/v1/relayers/lab")
        self.assertEqual(request.get_method(),"GET")
        for change in ({"network":"mainnet"},{"network_type":"evm"},{"id":"other"},
                       {"address":Keypair.random().public_key},{"paused":True},{"system_disabled":True}):
            self.adapter._opener.open.return_value=Response(json.dumps(
                {"success":True,"data":{**data,**change}}).encode())
            with self.assertRaises(Denied): self.adapter.assert_ready()

    def test_reject_bad_config(self):
        with self.assertRaises(Denied):
            RelayerEnvelopeSigner(port=8080,relayer_id="../bad",api_key="test",sponsor=self.key.public_key)


if __name__=="__main__":
    unittest.main()
