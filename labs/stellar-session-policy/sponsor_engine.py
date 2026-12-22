"""Isolated Testnet sponsor engine, NOT an HTTP endpoint or deployed service.

Only a trusted server adapter can register a grant and supply read_grant.
One persistent journal per sponsor, shared by all workers, is required.
The sponsor key never leaves this object. Never expose this object to a browser.
"""
from dataclasses import dataclass
import time
from stellar_sdk import Address, StrKey, TransactionBuilder, xdr
from stellar_sdk.soroban_rpc import AuthMode
from session_xdr import NETWORK, WORLD, credentials, verify_session, validate_envelope, sha, call_args
from stellar_sdk import scval
from sponsor_budget import Denied
from oz_relayer import verify_signed_envelope

RPC = "https://soroban-testnet.stellar.org"


@dataclass(frozen=True)
class Grant:
    account: str
    verifier: str
    rule: int
    public: bytes
    expires: int
    remaining: int

    def session_id(self):
        # A rule on the pinned account/network identifies a single budget.
        return sha(NETWORK.encode() + Address(self.account).to_xdr_sc_address().to_xdr_bytes()
                   + self.rule.to_bytes(4, "big")).hex()


def expired_without_inclusion(bounds, receipt):
    if bounds is None or receipt.status.value != "NOT_FOUND":
        return False
    start,end=bounds
    oldest=getattr(receipt,"oldest_ledger",None)
    latest=getattr(receipt,"latest_ledger",None)
    closed=getattr(receipt,"latest_ledger_close_time",None)
    return (all(type(v) is int and v>0 for v in (start,end,oldest,latest,closed))
            and oldest<=start<=latest and closed>end)


class SponsorEngine:
    def __init__(self, server, key, journal, read_grant, *, envelope_signer=None):
        # Dependency injection is for reviewed server-side code and offline tests.
        self._server = server
        self._key = key
        self._journal = journal
        self._read_grant = read_grant
        self.sponsor = key.public_key
        if envelope_signer is not None and (not callable(envelope_signer) or envelope_signer.public_key != self.sponsor):
            raise Denied("relayer signer does not match sponsor")
        self._envelope_signer = envelope_signer

    def _ledger(self):
        if self._server.get_network().passphrase != NETWORK:
            raise Denied("wrong sponsor network")
        ledger = self._server.get_latest_ledger()
        seq, closed = ledger.sequence, int(ledger.close_time)
        if type(seq) is not int or not 0 < seq < 2**32 - 30 or abs(time.time() - closed) > 90:
            raise Denied("stale sponsor ledger")
        return seq, closed

    def _grant(self, account, closed):
        grant = self._read_grant(account)
        if (not isinstance(grant, Grant) or grant.account != account
                or not StrKey.is_valid_contract(grant.account)
                or not StrKey.is_valid_contract(grant.verifier)
                or type(grant.rule) is not int or not 0 < grant.rule < 2**32
                or not isinstance(grant.public, bytes) or len(grant.public) != 32
                or type(grant.expires) is not int or not closed < grant.expires <= closed + 3600
                or type(grant.remaining) is not int or not 1 <= grant.remaining <= 60):
            raise Denied("unverified or inactive grant")
        return grant

    def prepare(self, account, action):
        """Return unsigned recorded auth only; no fee reservation or signing."""
        if self._journal.pending_submission(self.sponsor):
            raise Denied("sponsor has unresolved submission")
        latest, closed = self._ledger()
        grant = self._grant(account, closed)
        if not self._journal.owns_session(account, grant.session_id()):
            raise Denied("session not enrolled")
        tx = (TransactionBuilder(self._server.load_account(self.sponsor), NETWORK, base_fee=100)
              .append_invoke_contract_function_op(WORLD, "execute", call_args(account, action))
              .set_timeout(60).build())
        sim = self._server.simulate_transaction(tx, auth_mode=AuthMode.RECORD)
        if sim.error or sim.restore_preamble or not sim.results or len(sim.results[0].auth or []) != 1:
            raise Denied("recording simulation rejected")
        entry = xdr.SorobanAuthorizationEntry.from_xdr(sim.results[0].auth[0])
        c = credentials(entry, account)
        if c.signature != scval.to_void() or entry.root_invocation.function.contract_fn.args != call_args(account, action):
            raise Denied("recorded authorization mismatch")
        if not latest <= sim.latest_ledger <= latest + 2:
            raise Denied("recorded authorization stale")
        return {"authorization": entry.to_xdr(), "ledger": sim.latest_ledger}

    def allow_request(self, account, route):
        return self._journal.allow_ingress(account, route, time.time_ns()//1_000_000)

    def submit(self, account, signed_entry, *, tracked=False):
        """Accept only one signed authorization, never a client fee/envelope."""
        if not isinstance(signed_entry, str) or not 0 < len(signed_entry) <= 16384:
            raise Denied("invalid authorization size")
        generation = self._journal.preparation_generation(self.sponsor)
        latest, closed = self._ledger()
        grant = self._grant(account, closed)
        try:
            entry = xdr.SorobanAuthorizationEntry.from_xdr(signed_entry)
            if entry.to_xdr() != signed_entry:
                raise Denied("noncanonical authorization")
            credentials(entry, account)
            verify_session(entry, account, grant.verifier, grant.rule, grant.public, latest)
        except Denied:
            raise
        except Exception as exc:
            raise Denied("malformed signed authorization") from exc
        call = entry.root_invocation.function.contract_fn
        tx = (TransactionBuilder(self._server.load_account(self.sponsor), NETWORK, base_fee=100)
              .append_invoke_contract_function_op(WORLD, "execute", call.args, auth=[entry])
              .set_timeout(60).build())
        sim = self._server.simulate_transaction(tx, auth_mode=AuthMode.ENFORCE)
        if sim.error or sim.restore_preamble or not sim.results:
            raise Denied("enforced simulation rejected authorization")
        final = self._server.prepare_transaction(tx, sim)
        latest2, closed2 = self._ledger()
        if not latest <= sim.latest_ledger <= latest2 <= sim.latest_ledger + 2:
            raise Denied("simulation is stale")
        refreshed = self._grant(account, closed2)
        if refreshed != grant:
            raise Denied("grant changed during preparation")
        final, intent, body, fee = validate_envelope(final.to_xdr(), account, grant.verifier,
            grant.rule, grant.public, self.sponsor, latest2)
        if final.transaction.operations[0].auth[0] != entry:
            raise Denied("prepared authorization changed")
        # Reservation and single outstanding sequence gate commit atomically.
        # Even if sign or send fails, do not refund or resubmit.
        request_id = sha(entry.to_xdr_bytes()).hex() if tracked else None
        conditions=final.transaction.preconditions
        if conditions is None or conditions.time_bounds is None:
            raise Denied("missing transaction expiry")
        max_time=conditions.time_bounds.max_time
        if not closed2<max_time<=closed2+150:
            raise Denied("invalid transaction expiry")
        # Re-read source sequence immediately before the atomic reservation.
        # A concurrent worker finishing a transaction after this read changes
        # the generation; the reservation then rejects without charging fees.
        if self._server.load_account(self.sponsor).sequence + 1 != final.transaction.sequence:
            raise Denied("sponsor sequence changed during preparation")
        self._journal.reserve(grant.session_id(), intent, body, fee, closed2, sponsor=self.sponsor,
                              request_id=request_id,bounds=(sim.latest_ledger,max_time),generation=generation)
        if self._envelope_signer is None:
            final.sign(self._key)
        else:
            # No local secret is needed in the remote-signing branch. Validate
            # again at the engine boundary before sending the reserved body.
            unsigned = final.to_xdr()
            signed = self._envelope_signer(final)
            from stellar_sdk import TransactionEnvelope
            final = verify_signed_envelope(TransactionEnvelope.from_xdr(unsigned, NETWORK),
                                           signed.to_xdr(), self.sponsor)
        response = self._server.send_transaction(final)
        if response.hash != body:
            raise Denied("submission response hash mismatch")
        return {"hash": body, "status": response.status.value, "reserved_fee_stroops": fee, **({"request_id": request_id} if tracked else {})}

    def receipt(self, account):
        """Trusted caller must authenticate account access before calling this method."""
        row = self._journal.pending_submission(self.sponsor)
        if row is None:
            raise Denied("no pending sponsor submission")
        body, session = row
        # Authorization can expire or be revoked while a receipt is pending.
        # Require trusted historical session ownership, not a live grant.
        # No public receipt endpoint is exposed by this lab.
        if not self._read_grant.owns_session(account, session):
            raise Denied("pending submission belongs to another account")
        self._ledger()
        receipt = self._server.get_transaction(body)
        if receipt.transaction_hash != body:
            raise Denied("receipt hash mismatch")
        status = receipt.status.value
        if expired_without_inclusion(self._journal.submission_bounds(body),receipt):
            status="EXPIRED"
        if status in ("SUCCESS", "FAILED", "EXPIRED"):
            self._journal.finish_submission(self.sponsor, body, status)
        elif status != "NOT_FOUND":
            raise Denied("unexpected receipt status")
        return {"hash": body, "status": status}

    def receipt_request(self, account, request_id, *, cancel_unsubmitted=False):
        row = self._journal.reconcile_request(account, request_id, cancel_unsubmitted)
        if row is None:
            # Cannot prove non-inclusion merely from an unknown request.
            return {"request_id": request_id, "status": "UNKNOWN"}
        body, status = row
        if status=="CANCELLED":
            return {"request_id":request_id,"status":status}
        if status in ("SUCCESS", "FAILED", "EXPIRED"):
            return {"request_id": request_id, "hash": body, "status": status}
        self._ledger()
        result = self._server.get_transaction(body)
        if result.transaction_hash != body:
            raise Denied("receipt hash mismatch")
        status = result.status.value
        if expired_without_inclusion(self._journal.submission_bounds(body),result):
            status="EXPIRED"
        if status in ("SUCCESS", "FAILED", "EXPIRED"):
            try:
                self._journal.finish_submission(self.sponsor, body, status)
            except Denied:
                if self._journal.request_receipt(account, request_id) != (body,status):
                    raise
        elif status != "NOT_FOUND":
            raise Denied("unexpected receipt status")
        return {"request_id": request_id, "hash": body, "status": status}
