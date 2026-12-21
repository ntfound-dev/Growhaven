"""Disposable Testnet-only World proof. No wallet UI or production sponsor."""
import hashlib
import secrets
import io
import time
from pathlib import Path

from stellar_sdk import Address, Keypair, TransactionBuilder, scval, xdr
from stellar_sdk.auth import authorize_entry, authorize_invocation, authorization_payload_hash
from stellar_sdk.soroban_rpc import AuthMode
from session_xdr import (NETWORK, WORLD, V2, call_args, credentials, sign_session,
                         validate_envelope)
from sponsor_budget import BudgetJournal, Denied
from sponsor_engine import SponsorEngine
from sponsor_registry import VerifiedRegistry, AccountBinding
from sponsor_api import create_app
from deploy_testnet import cli, save, verify_core

CAP = 10 * 10**7  # Test fixture in stroops; not a production recommendation.


def delegated_owner(entry, account, owner_key, until):
    """OZ 0.8: delegated owner authorizes the structured preimage, not its hash.
    See pinned packages/accounts/src/smart_account/test/auth_entries.rs (MIT).
    """
    if entry.credentials.type != V2 or entry.credentials.address_v2.address != Address(account).to_xdr_sc_address():
        raise RuntimeError("Unexpected owner authorization credential")
    if entry.credentials.address_v2.signature != scval.to_void() or entry.root_invocation.sub_invocations:
        raise RuntimeError("Unsupported owner invocation tree")
    rules = scval.to_vec([scval.to_uint32(0)])
    preimages = []

    def smart_payload(preimage):
        preimages.append(scval.to_map({
            scval.to_symbol("account"): scval.to_address(account),
            scval.to_symbol("context_rule_ids"): rules,
            scval.to_symbol("signature_payload"): scval.to_bytes(authorization_payload_hash(preimage)),
        }))
        signer = scval.to_vec([scval.to_symbol("Delegated"), scval.to_address(owner_key.public_key)])
        signer_map = xdr.SCVal(xdr.SCValType.SCV_MAP,
                               map=xdr.SCMap([xdr.SCMapEntry(signer, scval.to_bytes(b""))]))
        return scval.to_map({scval.to_symbol("context_rule_ids"): rules,
                            scval.to_symbol("signers"): signer_map})

    signed = authorize_entry(entry, smart_payload, until, NETWORK)
    if len(preimages) != 1:
        raise RuntimeError("Unexpected smart account signing callback")
    invocation = xdr.SorobanAuthorizedInvocation(
        xdr.SorobanAuthorizedFunction(
            xdr.SorobanAuthorizedFunctionType.SOROBAN_AUTHORIZED_FUNCTION_TYPE_CONTRACT_FN,
            contract_fn=xdr.InvokeContractArgs(Address(account).to_xdr_sc_address(),
                xdr.SCSymbol(b"__check_auth"), [preimages[0]])),
        [])
    delegated = authorize_invocation(owner_key, owner_key.public_key, until, invocation, NETWORK)
    return [signed, delegated]


def prove(server, ids, owner_key, session_key, rule, report, output, check, revoke, *, remote=None):
    import json
    manifest = json.loads((Path(__file__).resolve().parents[2] / "core-manifest/manifest.json").read_text())
    if not manifest.get("core_verified") or manifest["contracts"]["world"]["id"] != WORLD:
        raise RuntimeError("Pinned verified World manifest required")
    verify_core("gh-session-lab-owner", manifest)
    account = ids["account"]
    owner = owner_key.public_key
    if remote is None:
        cli("keys", "generate", "gh-session-lab-sponsor", "--network", "testnet", "--fund")
        sponsor = Keypair.from_secret(cli("keys", "secret", "gh-session-lab-sponsor"))
    else:
        remote.assert_ready()
        sponsor = Keypair.from_public_key(remote.public_key)
        if sponsor.public_key == owner:
            raise RuntimeError("Sponsor and disposable owner must differ")
        check("private Testnet Relayer identity verified", True)
    report["world"] = WORLD
    report["sponsor"] = sponsor.public_key
    report["world_invoked"] = True
    save(output, report)
    journal = BudgetJournal(output.parent / "sponsor-budget.sqlite", 2 * CAP)
    registry = VerifiedRegistry(server, journal, {
        account: AccountBinding(owner, ids["policy"], ids["verifier"])
    })
    grant = registry.enroll(account, CAP, 2 * CAP)
    session_id = grant.session_id()
    check("live registry grant verified", grant.rule == rule
          and grant.public == session_key.raw_public_key() and grant.remaining == 2)
    engine = SponsorEngine(server, sponsor, journal, registry, envelope_signer=remote)
    token = secrets.token_urlsafe(32)
    app = create_app(engine, registry, {account: hashlib.sha256(token.encode()).hexdigest()}, CAP, 2 * CAP)

    def api(path, body, authorized=True):
        # WSGI invoked locally: real API handler and live Testnet RPC, no public
        # listener, no credentials or authorization XDR in the report.
        raw = json.dumps(body).encode()
        statuses = []
        time.sleep(0.55)  # respect the lab request limiter
        response = app({
            "REQUEST_METHOD": "POST", "PATH_INFO": path,
            "HTTP_AUTHORIZATION": "Bearer " + (token if authorized else "x"*43),
            "CONTENT_LENGTH": str(len(raw)), "CONTENT_TYPE": "application/json",
            "wsgi.input": io.BytesIO(raw),
        }, lambda status, headers: statuses.append(status))
        return int(statuses[0].split()[0]), json.loads(b"".join(response))

    def api_ok(path, body):
        status, result = api(path, body)
        if status != 200:
            raise RuntimeError("Sponsor API " + path + " failed: HTTP " + str(status))
        return result

    def build(key, args, method="execute"):
        return (TransactionBuilder(server.load_account(key.public_key), NETWORK, base_fee=100)
                .append_invoke_contract_function_op(WORLD, method, args).set_timeout(90).build())

    def simulation(tx, enforce=False):
        return server.simulate_transaction(tx, auth_mode=AuthMode.ENFORCE if enforce else AuthMode.RECORD)

    def recorded(tx):
        sim = simulation(tx)
        if sim.error or sim.restore_preamble or not sim.results:
            raise RuntimeError("Recording simulation failed: " + str(sim.error))
        entries = [xdr.SorobanAuthorizationEntry.from_xdr(v) for v in sim.results[0].auth]
        if len(entries) != 1:
            raise RuntimeError("Expected exactly one smart-account authorization")
        return entries[0], sim.latest_ledger

    def submit(key, tx, label, use_budget=False):
        sim = simulation(tx, True)
        if sim.error or sim.restore_preamble or not sim.results:
            raise RuntimeError(label + " enforced simulation failed: " + str(sim.error))
        final = server.prepare_transaction(tx, sim)
        fee = final.transaction.fee
        if not 0 < fee <= CAP:
            raise RuntimeError("Testnet fee ceiling exceeded")
        if use_budget:
            final, intent, body, fee = validate_envelope(final.to_xdr(), account, ids["verifier"],
                rule, session_key.raw_public_key(), sponsor.public_key, sim.latest_ledger)
            journal.reserve(session_id, intent, body, fee, int(server.get_latest_ledger().close_time))
            if final.hash_hex() != body:
                raise RuntimeError("Reserved body changed")
        row = {"method": label, "prepared_fee_stroops": fee,
               "min_resource_fee_stroops": sim.min_resource_fee, "hash": final.hash_hex(), "status": "submitting"}
        report["transactions"].append(row)
        save(output, report)
        final.sign(key)
        submitted = server.send_transaction(final)
        if submitted.status.value != "PENDING":
            raise RuntimeError("Submission not pending: " + submitted.status.value)
        receipt = server.poll_transaction(final.hash_hex(), max_attempts=90)
        row.update(status=receipt.status.value, ledger=receipt.ledger)
        if receipt.result_xdr:
            row["charged_fee_stroops"] = xdr.TransactionResult.from_xdr(receipt.result_xdr).fee_charged.int64
        save(output, report)
        check(label + " confirmed", receipt.status.value == "SUCCESS")

    def manual(label, opcode, args):
        tx = build(owner_key, [scval.to_address(account), scval.to_uint32(opcode), scval.to_vec(args)])
        entry, latest = recorded(tx)
        tx.transaction.operations[0].auth = delegated_owner(entry, account, owner_key, latest + 20)
        submit(owner_key, tx, label)

    def player():
        sim = simulation(build(owner_key, [scval.to_address(account)], "player"))
        if sim.error or not sim.results:
            raise RuntimeError("Player lookup failed: " + str(sim.error))
        return xdr.SCVal.from_xdr(sim.results[0].xdr)

    variant = lambda name: scval.to_vec([scval.to_symbol(name)])
    username = "sa_" + secrets.token_hex(4)
    manual("owner create disposable character", 1025, [scval.to_string(username), variant("Female")])
    manual("owner claim farmer starter", 1281, [variant("Farmer")])
    manual("owner plant wheat", 2049, [variant("Plant"), scval.to_symbol("wheat")])
    before = player()

    def recovery(entry=None, wrong_key=False):
        tx = build(sponsor, call_args(account, "Rest"))
        if entry is None:
            entry, latest = recorded(tx)
            credentials(entry, account)
            if not wrong_key and hasattr(session_key, "sign_entry"):
                entry = session_key.sign_entry(entry, "Rest")
            else:
                entry = sign_session(entry, account, ids["verifier"], rule,
                                     Keypair.random() if wrong_key else session_key, latest, latest + 20)
        tx.transaction.operations[0].auth = [entry]
        return tx, entry

    def rejects(label, tx):
        sim = simulation(tx, True)
        if sim.restore_preamble or not sim.error:
            raise RuntimeError("Expected authorization rejection: " + label)
        report.setdefault("rejections", {})[label] = str(sim.error)
        check(label + " rejected by enforced simulation", True)

    bad, _ = recovery(wrong_key=True)
    rejects("wrong session key", bad)
    check("API rejects missing credential", api("/prepare", {"action":"Rest"}, False)[0] == 401)
    prepared = api_ok("/prepare", {"action":"Rest"})
    unsigned = xdr.SorobanAuthorizationEntry.from_xdr(prepared["authorization"])
    latest = prepared["ledger"]
    if hasattr(session_key, "sign_entry"):
        entry = session_key.sign_entry(unsigned, "Rest")
        check("JavaScript live authorization produced", True)
    else:
        entry = sign_session(unsigned, account, ids["verifier"], rule, session_key, latest, latest + 20)
    check("API recorded authorization signed", entry.credentials.address_v2.signature != scval.to_void())
    request_id = hashlib.sha256(entry.to_xdr_bytes()).hexdigest()
    row = {"method":"API sponsored recovery","request_id":request_id,"status":"submitting"}
    report["transactions"].append(row)
    save(output, report)
    submitted = api_ok("/submit", {"authorization":entry.to_xdr()})
    check("API sponsor submitted", submitted["request_id"] == request_id
          and submitted["status"] == "PENDING" and 0 < submitted["reserved_fee_stroops"] <= CAP)
    row.update(hash=submitted["hash"], prepared_fee_stroops=submitted["reserved_fee_stroops"])
    save(output, report)
    # Poll only receipt; never send the authorization again on uncertainty.
    receipt = server.poll_transaction(submitted["hash"], max_attempts=90)
    result = api_ok("/receipt", {"request_id":request_id})
    row.update(status=result["status"], ledger=receipt.ledger)
    if receipt.result_xdr:
        row["charged_fee_stroops"] = xdr.TransactionResult.from_xdr(receipt.result_xdr).fee_charged.int64
    save(output, report)
    check("API signed recovery confirmed", receipt.status.value == "SUCCESS"
          and result["status"] == "SUCCESS" and result["hash"] == submitted["hash"])
    check("API terminal receipt retained", api_ok("/receipt", {"request_id":request_id}) == result)
    after = player()
    check("recovery changed player state", before != after)
    replay, _ = recovery(entry)
    rejects("replayed session authorization", replay)
    check("replay left player state unchanged", player() == after)
    # Prepare a fresh valid signature while the rule still exists; the same
    # entry must be rejected after on-chain revocation. Never submit it.
    stale, _ = recovery()
    revoke()
    journal.revoke(session_id)
    rejects("revoked session authorization", stale)
    check("revocation left player state unchanged", player() == after)
    report["reserved_session_fee_stroops"] = journal.spent(session_id)
    report["world_session_verified"] = True
    report["sponsor_api_verified"] = True
    report["oz_relayer_verified"] = remote is not None
    report["javascript_signer_verified"] = hasattr(session_key, "sign_entry")
    save(output, report)
