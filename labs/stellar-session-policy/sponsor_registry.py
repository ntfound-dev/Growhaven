"""Testnet-only grant registry. No public registration or dynamic budgets.

Allowlist is operator configuration, not request data. The RPC is trusted for
ledger reads. This module must stay server-side.
"""
from dataclasses import dataclass
import time
from stellar_sdk import Address, StrKey, scval, xdr
from session_xdr import NETWORK
from sponsor_engine import Grant
from sponsor_budget import Denied

HASHES = {
    "account": "c5170bb286111a097632ba56e3749e5f054db83b60dd1b9d0e1c8cd33911767f",
    "policy": "221b1863876c705387854938eeb1677bd68e4cc78386299859372e30ff940706",
    "verifier": "42f3806ae5acaf6816d487cfccc3269ae5bd70b84483e68f42a3c8d237029af8",
}


@dataclass(frozen=True)
class AccountBinding:
    owner: str
    policy: str
    verifier: str


def key(account, value):
    return xdr.LedgerKey(xdr.LedgerEntryType.CONTRACT_DATA,
        contract_data=xdr.LedgerKeyContractData(Address(account).to_xdr_sc_address(), value,
            xdr.ContractDataDurability.PERSISTENT))


def instance_key(account):
    return key(account, xdr.SCVal(xdr.SCValType.SCV_LEDGER_KEY_CONTRACT_INSTANCE))


def tag(name):
    return scval.to_vec([scval.to_symbol(name)])


def field(mapping, name):
    rows = [e.val for e in (mapping.sc_map if mapping else []) if e.key == name]
    if len(rows) != 1:
        raise Denied("missing or ambiguous grant field")
    return rows[0]


def value(snapshot, requested):
    rows = [e for e in snapshot.entries or [] if e.key == requested.to_xdr()]
    if len(rows) != 1:
        raise Denied("missing grant ledger entry")
    row = rows[0]
    # Leave enough ledger lifetime for the bounded signed-authorization window.
    # Missing/archived or near-archive entries require explicit owner maintenance;
    # the sponsor never implicitly pays for restoration or TTL extension.
    if type(row.live_until_ledger) is not int or row.live_until_ledger < snapshot.latest_ledger + 30:
        raise Denied("grant entry archived or near archive")
    data = xdr.LedgerEntryData.from_xdr(row.xdr)
    if data.type != xdr.LedgerEntryType.CONTRACT_DATA:
        raise Denied("unexpected ledger data")
    d, k = data.contract_data, requested.contract_data
    if (d.contract, d.key, d.durability) != (k.contract, k.key, k.durability):
        raise Denied("ledger identity mismatch")
    return d.val


def instance(snapshot, requested, kind):
    v = value(snapshot, requested)
    if v.type != xdr.SCValType.SCV_CONTRACT_INSTANCE or v.instance is None:
        raise Denied("expected contract instance")
    code = v.instance.executable
    if code.type != xdr.ContractExecutableType.CONTRACT_EXECUTABLE_WASM or code.wasm_hash.hash.hex() != HASHES[kind]:
        raise Denied("unreviewed " + kind + " WASM")
    return v.instance.storage


def active(storage):
    n = scval.from_uint32(field(storage, tag("Active")))
    if not 0 < n < 2**32:
        raise Denied("invalid active rule")
    return n


class VerifiedRegistry:
    def __init__(self, server, journal, bindings):
        self.server, self.journal = server, journal
        self.bindings = dict(bindings)
        for account, b in self.bindings.items():
            if (not isinstance(b, AccountBinding) or not StrKey.is_valid_ed25519_public_key(b.owner)
                    or any(not StrKey.is_valid_contract(a) for a in (account,b.policy,b.verifier))
                    or len({account,b.policy,b.verifier}) != 3):
                raise Denied("invalid operator account binding")

    def __call__(self, account):
        b = self.bindings.get(account)
        if b is None:
            raise Denied("account not enrolled by operator")
        if self.server.get_network().passphrase != NETWORK:
            raise Denied("wrong registry network")
        a, p, v = map(instance_key, (account,b.policy,b.verifier))
        first = self.server.get_ledger_entries([a])
        rule = active(instance(first,a,"account"))
        g = key(b.policy, scval.to_vec([scval.to_symbol("Grant"),scval.to_address(account),scval.to_uint32(rule)]))
        snapshot = self.server.get_ledger_entries([a,p,v,g])
        if len(snapshot.entries or []) != 4 or snapshot.latest_ledger < first.latest_ledger:
            raise Denied("incomplete or regressed grant snapshot")
        storage = instance(snapshot,a,"account")
        instance(snapshot,p,"policy")
        instance(snapshot,v,"verifier")
        if active(storage) != rule:
            raise Denied("active rule changed")
        config = field(storage,tag("Config")).map
        for name, expected in (("owner",b.owner),("policy",b.policy),("verifier",b.verifier)):
            if field(config,scval.to_symbol(name)) != scval.to_address(expected):
                raise Denied("account configuration mismatch")
        grant = value(snapshot,g).map
        signer = field(grant,scval.to_symbol("signer"))
        items = signer.vec.sc_vec if signer.vec else []
        if len(items) != 3 or items[:2] != [scval.to_symbol("External"),scval.to_address(b.verifier)]:
            raise Denied("unexpected grant signer")
        public = scval.from_bytes(items[2])
        expires = scval.from_uint64(field(grant,scval.to_symbol("expires")))
        remaining = scval.from_uint32(field(grant,scval.to_symbol("remaining")))
        ledger = self.server.get_latest_ledger()
        closed = int(ledger.close_time)
        if ledger.sequence != snapshot.latest_ledger or abs(time.time()-closed)>90:
            raise Denied("grant snapshot stale or ledger advanced")
        if len(public)!=32 or not closed<expires<=closed+3600 or not 1<=remaining<=60:
            raise Denied("inactive grant")
        return Grant(account,b.verifier,rule,public,expires,remaining)

    def enroll(self, account, tx_cap, session_cap):
        grant = self(account)
        self.journal.enroll_verified(grant.session_id(), account, grant.expires, tx_cap, session_cap)
        return grant

    def owns_session(self, account, session):
        return account in self.bindings and self.journal.owns_session(account,session)
