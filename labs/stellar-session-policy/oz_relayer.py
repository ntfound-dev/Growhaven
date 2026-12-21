"""Operator-only OpenZeppelin Relayer sign-transaction adapter.

The lab retains RPC submission, authorization validation and fee accounting.
No public endpoint, fee bump, delegated wallet consent or retry of writes.
Connect only to a trusted loopback Relayer configured for Stellar Testnet.
"""
import json
import os
import re
from urllib.request import Request, build_opener, HTTPRedirectHandler, ProxyHandler
from stellar_sdk import Keypair, StrKey, TransactionEnvelope, xdr
from session_xdr import NETWORK
from sponsor_budget import Denied


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        raise Denied("relayer redirect refused")


def verify_signed_envelope(unsigned, signed, sponsor):
    """Verify exact body and a single correct source signature on Testnet."""
    try:
        if not isinstance(signed, str) or not 0 < len(signed) <= 262144:
            raise Denied("invalid relayer envelope size")
        raw = xdr.TransactionEnvelope.from_xdr(signed)
        if raw.type != xdr.EnvelopeType.ENVELOPE_TYPE_TX or len(raw.v1.signatures) != 1:
            raise Denied("expected one regular envelope signature")
        tx = TransactionEnvelope.from_xdr(signed, NETWORK)
        if (tx.to_xdr() != signed or tx.hash() != unsigned.hash()
                or raw.v1.tx != xdr.TransactionEnvelope.from_xdr(unsigned.to_xdr()).v1.tx
                or tx.transaction.source.account_id != sponsor
                or tx.transaction.source.account_muxed is not None):
            raise Denied("relayer changed prepared transaction")
        key = Keypair.from_public_key(sponsor)
        sig = raw.v1.signatures[0]
        if sig.hint.signature_hint != key.signature_hint() or len(sig.signature.signature) != 64:
            raise Denied("unexpected relayer signature")
        key.verify(unsigned.hash(), sig.signature.signature)
        return tx
    except Denied:
        raise
    except Exception as exc:
        raise Denied("invalid relayer signature or envelope") from exc


class RelayerEnvelopeSigner:
    def __init__(self, *, port, relayer_id, api_key, sponsor):
        if (type(port) is not int or not 1 <= port <= 65535
                or not isinstance(relayer_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", relayer_id)
                or not isinstance(api_key, str) or not 1 <= len(api_key) <= 4096
                or any(ord(c) < 33 or ord(c) > 126 for c in api_key)
                or not StrKey.is_valid_ed25519_public_key(sponsor)):
            raise Denied("invalid private relayer configuration")
        self.public_key = sponsor
        self._id = relayer_id
        self._base = f"http://127.0.0.1:{port}/api/v1/relayers/{relayer_id}"
        self._url = self._base + "/sign-transaction"
        self._token = api_key
        self._opener = build_opener(ProxyHandler({}), NoRedirect())

    @classmethod
    def from_environment(cls):
        try:
            return cls(port=int(os.environ["GH_OZ_RELAYER_PORT"]),
                       relayer_id=os.environ["GH_OZ_RELAYER_ID"],
                       api_key=os.environ["GH_OZ_RELAYER_API_KEY"],
                       sponsor=os.environ["GH_OZ_RELAYER_SPONSOR"])
        except (KeyError, ValueError):
            raise Denied("private Testnet Relayer configuration required") from None

    def assert_ready(self):
        """Read-only identity gate before deploying even disposable contracts."""
        request = Request(self._base, method="GET",
                          headers={"Authorization": "Bearer " + self._token})
        try:
            with self._opener.open(request, timeout=10) as response:
                if response.status != 200:
                    raise Denied("relayer metadata unavailable")
                raw = response.read(524289)
                if len(raw) > 524288:
                    raise Denied("relayer metadata too large")
                result = json.loads(raw)
            data = result.get("data")
            if (result.get("success") is not True or not isinstance(data, dict)
                    or data.get("id") != self._id or data.get("address") != self.public_key
                    or data.get("network_type") != "stellar" or data.get("network") != "testnet"
                    or data.get("paused") is not False or data.get("system_disabled") is not False):
                raise Denied("relayer identity, network or availability mismatch")
        except Denied:
            raise
        except Exception:
            raise Denied("private relayer metadata unavailable") from None

    def __call__(self, unsigned):
        # Called only by SponsorEngine AFTER durable reservation. No sign retry.
        if (unsigned.signatures or unsigned.transaction.source.account_id != self.public_key
                or unsigned.transaction.source.account_muxed is not None):
            raise Denied("invalid unsigned sponsor envelope")
        body = json.dumps({"unsigned_xdr": unsigned.to_xdr()}).encode("utf-8")
        request = Request(self._url, data=body, method="POST",
                          headers={"Authorization": "Bearer " + self._token,
                                   "Content-Type": "application/json"})
        try:
            with self._opener.open(request, timeout=15) as response:
                if response.status != 200:
                    raise Denied("relayer signing rejected")
                raw = response.read(524289)
                if len(raw) > 524288:
                    raise Denied("relayer response too large")
                result = json.loads(raw)
            if result.get("success") is not True or not isinstance(result.get("data"), dict):
                raise Denied("relayer signing rejected")
            return verify_signed_envelope(unsigned, result["data"].get("signedXdr"),
                                          self.public_key)
        except Denied:
            raise
        except Exception:
            # Never include credentials, request XDR or response body in errors.
            raise Denied("relayer signing unavailable; reconcile reserved request") from None
