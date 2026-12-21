"""Testnet-only XDR codec and sponsor envelope gate; no signer service or RPC.

The on-chain account and policy remain the authority. The caller must supply
trusted grant metadata, a fresh ledger sequence and an enforced RPC simulation
before reserving/signing. Fee-bump and delegated credentials are deliberately
unsupported in this initial gate.
"""
import hashlib
from stellar_sdk import Address, Keypair, TransactionEnvelope, scval, xdr
from stellar_sdk.auth import authorize_entry, authorization_payload_hash, build_authorization_preimage
from stellar_sdk.operation import InvokeHostFunction
from sponsor_budget import Denied

NETWORK = "Test SDF Network ; September 2015"
WORLD = "CATC74L36BCGYLDN3RKKD4RKAMTWMDGXU2WS2LMY2J5MDFJE62Z55PA7"
V2 = xdr.SorobanCredentialsType.SOROBAN_CREDENTIALS_ADDRESS_V2
RECOVERY = ("Rest", "Sleep", "Drink")


def sha(data):
    return hashlib.sha256(data).digest()


def call_args(account, action):
    if action not in RECOVERY or not account.startswith("C"):
        raise Denied("unsupported recovery or actor")
    return [scval.to_address(account), scval.to_uint32(3073),
            scval.to_vec([scval.to_vec([scval.to_symbol(action)])])]


def validate_call(call, account):
    if call.contract_address != Address(WORLD).to_xdr_sc_address() or call.function_name.sc_symbol != b"execute":
        raise Denied("wrong target")
    if not any(call.args == call_args(account, action) for action in RECOVERY):
        raise Denied("wrong actor/opcode/arguments")


def credentials(entry, account):
    if entry.credentials.type != V2:
        raise Denied("address-bound V2 credential required")
    c = entry.credentials.address_v2
    if c is None or c.address != Address(account).to_xdr_sc_address():
        raise Denied("wrong credential account")
    root = entry.root_invocation
    if root.sub_invocations or root.function.type != xdr.SorobanAuthorizedFunctionType.SOROBAN_AUTHORIZED_FUNCTION_TYPE_CONTRACT_FN:
        raise Denied("unexpected invocation tree")
    validate_call(root.function.contract_fn, account)
    return c


def signer_id(verifier, public):
    if not verifier.startswith("C") or len(public) != 32:
        raise Denied("invalid verifier/key")
    return scval.to_vec([scval.to_symbol("External"), scval.to_address(verifier), scval.to_bytes(public)])


def rule_vector(rule):
    if type(rule) is not int or not 0 < rule < 2**32:
        raise Denied("invalid session rule")
    return scval.to_vec([scval.to_uint32(rule)])


def auth_digest(payload, rule, account):
    # OZ 0.8 canonical, account-bound AuthDigestPreimage.
    return sha(scval.to_map({scval.to_symbol("account"): scval.to_address(account), scval.to_symbol("context_rule_ids"): rule_vector(rule), scval.to_symbol("signature_payload"): scval.to_bytes(payload)}).to_xdr_bytes())


def signature_value(verifier, public, rule, signature):
    # OZ's External signer is a Soroban Vec used as a map key. It is
    # valid XDR, but Python's SCVal(Vec) is not hashable. Preserve the
    # canonical one-entry map directly instead of converting to a dict.
    signer_map = xdr.SCVal(
        xdr.SCValType.SCV_MAP,
        map=xdr.SCMap([xdr.SCMapEntry(signer_id(verifier, public),
                                     scval.to_bytes(signature))]),
    )
    return scval.to_map({
        scval.to_symbol("context_rule_ids"): rule_vector(rule),
        scval.to_symbol("signers"): signer_map,
    })


def sign_session(entry, account, verifier, rule, key, latest, valid_until):
    c = credentials(entry, account)
    if c.signature != scval.to_void():
        raise Denied("refusing to replace an existing signature")
    if type(latest) is not int or type(valid_until) is not int or not 0 < latest < valid_until <= latest + 30:
        raise Denied("invalid authorization lifetime")

    def signer(preimage):
        digest = auth_digest(authorization_payload_hash(preimage), rule, account)
        return signature_value(verifier, key.raw_public_key(), rule, key.sign(digest))

    return authorize_entry(entry, signer, valid_until, NETWORK)


def verify_session(entry, account, verifier, rule, public, latest):
    c = credentials(entry, account)
    expires = c.signature_expiration_ledger.uint32
    if type(latest) is not int or not 0 < latest <= expires <= latest + 30:
        raise Denied("authorization ledger expired or too far ahead")
    try:
        fields = scval.from_map(c.signature)
        signatures = fields[scval.to_symbol("signers")]
        if signatures.type != xdr.SCValType.SCV_MAP or signatures.map is None:
            raise Denied("invalid signer map")
        entries = signatures.map.sc_map
        if len(entries) != 1 or entries[0].key != signer_id(verifier, public):
            raise Denied("unexpected signer")
        signature = scval.from_bytes(entries[0].val)
        if len(signature) != 64 or c.signature != signature_value(verifier, public, rule, signature):
            raise Denied("unexpected signature payload")
        preimage = build_authorization_preimage(entry, expires, NETWORK)
        Keypair.from_raw_ed25519_public_key(public).verify(
            auth_digest(authorization_payload_hash(preimage), rule, account), signature)
    except Denied:
        raise
    except Exception as exc:
        raise Denied("invalid session signature") from exc
    # Same nonce cannot be charged twice even if expiry or envelope changes.
    return sha(Address(account).to_xdr_sc_address().to_xdr_bytes() +
               c.nonce.to_xdr_bytes() + NETWORK.encode()).hex()


def validate_envelope(encoded, account, verifier, rule, public, sponsor, latest):
    """Return canonical unsigned envelope, intent digest, body hash, max fee."""
    try:
        raw = xdr.TransactionEnvelope.from_xdr(encoded)
        if raw.type != xdr.EnvelopeType.ENVELOPE_TYPE_TX or raw.v1.signatures:
            raise Denied("only unsigned regular V1 envelopes supported")
        tx = TransactionEnvelope.from_xdr(encoded, NETWORK)
        if tx.transaction.source.account_id != sponsor or tx.transaction.source.account_muxed is not None:
            raise Denied("wrong sponsor source")
        if len(tx.transaction.operations) != 1:
            raise Denied("exactly one operation required")
        op = tx.transaction.operations[0]
        if not isinstance(op, InvokeHostFunction) or op.source is not None or len(op.auth) != 1:
            raise Denied("unexpected operation or authorizations")
        if op.host_function.type != xdr.HostFunctionType.HOST_FUNCTION_TYPE_INVOKE_CONTRACT:
            raise Denied("unexpected host function")
        call = op.host_function.invoke_contract
        validate_call(call, account)
        entry = op.auth[0]
        intent = verify_session(entry, account, verifier, rule, public, latest)
        if entry.root_invocation.function.contract_fn != call:
            raise Denied("authorization does not match operation")
        fee = tx.transaction.fee
        if type(fee) is not int or fee <= 0:
            raise Denied("invalid fee")
        return tx, intent, tx.hash_hex(), fee
    except Denied:
        raise
    except Exception as exc:
        raise Denied("malformed or unsupported envelope") from exc
