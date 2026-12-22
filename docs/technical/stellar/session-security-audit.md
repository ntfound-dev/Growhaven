# Stellar Auto-sign internal release-readiness audit

Current evidence reconciliation, not an independent penetration test. [CI #15](https://github.com/ntfound-dev/Growhaven/actions/runs/50729595604) passed 30 Python fixtures; [Relayer proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) passed actual recovery and revocation. Prior findings remain traceable.

| Finding | Current disposition |
|---|---|
| AS-01 | Shared owner/world journal regression passed; cross-device/world sequencing open. |
| AS-02 | Bounded expiry reconciliation and tombstone implemented; production recovery open. |
| AS-03 | Stale panel/account change and physical UI acceptance open. |
| AS-04 | Private runner signing verified; multi-worker sequencing and limits open. |
| AS-05 | TTL/archive/restore runbook open. |
| AS-06 | SDK/fixtures verified; physical Varial and full session dialog open. |
| AS-07 | Persistent sponsor and public provisioning not enabled. |

NO-GO for public Auto-sign and mainnet. Historical findings are not automatically closed by CI success.

---

## Historical engineering record — not current instructions


- Review date: 2026-12-17
- Reviewed revision: `aa541af0624faf17321cb6c34e7ffae82b0c203a`
- Scope: session contracts, browser owner lifecycle, recovery client, shared panel, sponsor API/engine/registry/journal, local wallet harness and provisioning.
- Method: static source review, prior CI job/step inspection and actual Testnet proof logs. Not an independent penetration test or security certification.

## Verified evidence

- Policy Lab #15 (50069289543): native tests, budget journal tests, XDR/engine/registry/API fixture tests, provisioning syntax/help and WASM build passed.
- Browser Wallet #19 (50066102914): shared-panel lab bundle build and desktop/mobile manual transport fixture passed. This is not a physical Varial or full lab UI test.
- World Testnet Proof #3 (50064636088): 26 logged checks passed, including actual JavaScript grant activation, signed Rest recovery through sponsor API, changed World state, replay rejection and revocation. Sleep and Drink are allowlisted and covered by policy checks, not individually confirmed in this live proof.

## Findings

| ID | Severity | Location | Observation | Release requirement |
|---|---|---|---|---|
| AS-01 | High | packages/wallet/stellar/transport.mjs; session-owner-lifecycle.mjs | Shared owner lock exists but the manual transport only checks its own pending key. The session lifecycle uses an account-specific journal. Pending grant/revoke can be bypassed by a manual request or another C-account for the same owner after the lock is released. | Unify owner-source sequence/pending coordination, add cross-tab and cross-account tests. |
| AS-02 | High | session-owner-lifecycle.mjs; sponsored-recovery.mjs; sponsor_engine.py; sponsor_budget.py | Owner NOT_FOUND never clears; a client journals before submit even when API rejects before reservation, leaving UNKNOWN; sponsor reservation before signing is safe against duplicate fees but a crash or non-included tx can block the sponsor indefinitely. | Persist inclusion bounds, use trusted complete ledger-history proof of expiry/non-inclusion; design authenticated request reconciliation/tombstones and operator recovery. Never clear on UNKNOWN alone or blindly retry. |
| AS-03 | Medium | session-panel.mjs; labs/stellar-session-policy/wallet_lab_entry.mjs | Panel uses cached grant status and tick only redraws. Recovery buttons check local phase, not expiry or current wallet identity. Signer revalidates before signing, so this is not evidence of authorization bypass. | Revalidate on account/network changes and before actions; invalidate stale state, stop signing and display accurate pending/revoke status. |
| AS-04 | Medium | labs/stellar-session-policy/sponsor_api.py; sponsor_engine.py; serve_wallet_lab.py | Local in-memory rate limit and one outstanding sponsor sequence gate. Shared SQLite reservations are atomic, but a multi-worker request may prepare against a stale sequence before another request finishes. | Keep one durable serialized signer per sponsor, verify sequence freshness, shared ingress/authentication limits and bounded requests before public hosting. |
| AS-05 | Medium | account/src/lib.rs; src/lib.rs; grant readers | Archived/missing entries fail closed, but no reviewed TTL renewal/restoration runbook; uninstall requires persistent grant to exist. Long-lived accounts need archive/restore and revocation tests. | Test expiration, archived storage, restored rule/used-key history, owner revocation. |
| AS-06 | Medium | tools/tests/wallet/stellar-browser.mjs; stellar-session-recovery.test.mjs; provision_wallet_lab.py | Browser fixture tests manual transport; lab bundle builds but actual dialog and physical Varial flow are untested. Recovery client fixture stubs the signer; latest provisioning CI only checks syntax/help. | Full DOM acceptance with actual lifecycle and sponsored recovery; physical wallet grant/revoke and disposable provisioning proof. |
| AS-07 | Release gate | sponsor config; app/pages/stellar-entry.mjs | No durable funded public sponsor, player identity migration, or gameplay activation. Current manual G-account and test smart C-account are distinct identities. Lab caps are not production budgets. | Keep gated; establish explicit identity and account provisioning design, budget and hosting, independent review before enabling. |

## Positive controls

The reviewed account requires owner authorization for grant and revoke, exposes no generic rule-management or upgrade entry point, and limits one active rule. The policy checks the exact World, actor, execute opcode 3073, action variant, authenticated signer, ledger-time expiry and remaining quota. The live proof verified the reviewed deployed contract hashes and the World manifest. The sponsor constructs its own envelope, verifies authorization, enforces simulation and atomically reserves full fees before signing. No session private key is persisted by the browser signer; no automatic resubmission is allowed on unknown receipt.

## Decision

NO-GO for production or enabling auto-sign for existing Stellar players. Continue isolated Testnet trials only. Resolve AS-01 and AS-02 first, then AS-03 through AS-06; complete AS-07 before release. The findings are static review observations and coverage gaps, not evidence that funds have been lost or authorization bypassed. No implementation changes in this audit-only revision. Gno/Adena and World contracts remain unchanged.

## Remediation batch 1 (candidate)

AS-01: manual transport and owner lifecycle now use a single owner/world journal and the existing shared browser lock. New session writes reserve the same slot as manual writes. Legacy per-C-account records are discovered and preserved until their owning lifecycle resolves them; ambiguous multiple records fail closed. Manual receipt handling cannot accidentally clear a session transaction. AS-02 (owner portion): persist simulation ledger and envelope max time, and reuse the established bounded non-inclusion predicate before clearing a NOT_FOUND transaction. Legacy records without inclusion bounds stay pending. Tests cover manual versus session, different C-accounts, legacy recovery, incomplete history and definitive expiry. CI pending. Sponsor UNKNOWN/NOT_FOUND reconciliation remains open; the shared journal is origin-local, not cross-device. No permission expansion or production activation.

## Remediation batch 2 (candidate)

Batch 1 passed all four regressions (Wallet Transport #27, Browser Wallet #20, Frontend #33, Stellar #82). AS-02 sponsor portion: record the exact envelope time bound and simulation ledger atomically with the fee reservation; only trusted RPC NOT_FOUND with full retained inclusion history and ledger close after expiry releases the sponsor gate. Existing records without bounds stay blocked for operator review. An authenticated account can explicitly reconcile an UNKNOWN request by creating an account-scoped cancellation tombstone, atomically competing with reservation. Already-reserved requests cannot be cancelled by this operation. Fees are not refunded, terminal receipts persist, late submissions of cancelled digests are rejected, and no retry is triggered. Local browser asks confirmation on a subsequent receipt check. Tests include wrong-account receipt, late reservation, partial history, definitive expiry and retained fee. CI pending. Scope remains isolated recovery; no change to Gno or session contract permissions. AS-03 through AS-07 remain open; multi-worker/public sponsor deployment is not authorized.

## Shared visual HUD follow-up

The Stellar scene now uses the common palette, HUD grid and disclosure controller with scene-relative analog/interact positioning. The right-side map and view controls use the existing toolbar icon dimensions; player resource labels remain profession-specific. Map navigation, presence, facilities and manual wallet actions are unchanged. This is a presentation batch, not full Gno/Stellar feature or UI parity: login/onboarding, facility dialogs and the active auto-sign integration still need further convergence. No session permission expansion, wallet migration or contract deployment.

## Remediation batch 4 — durable sponsor sequencing (candidate)

AS-04: sponsor preparation snapshots a journal-backed generation before loading the source account. Every definitive receipt increments the generation atomically with releasing the pending gate. The engine rechecks the actual source sequence immediately before reservation; reservation rejects stale generations before any fee debit. Authenticated per-account/per-route ingress throttling now uses the shared SQLite journal, including across worker restarts. Tests exercise stale source sequence, completion between simulation and reservation, and concurrent rate limits. This assumes all workers share a local durable SQLite file and the dedicated sponsor is not used by other applications. It is not a distributed deployment, global ingress protection, or public sponsor. CI pending. AS-05–07 remain open; no expanded session permission or public activation.

## Remediation batch 5 — expiration and archive boundary (candidate)

AS-04 batch 4 passed [Protocol 30 CI](https://github.com/ntfound-dev/Growhaven/actions/runs/50932098021). AS-05: registry rejects missing, archived and near-archive account/policy/verifier/grant entries (less than 30 ledgers of live TTL remaining). No sponsor restoration or extension is attempted. Offline restored-snapshot regression preserves the existing fee journal and duplicate-intent rejection; it does not model a real ledger restoration. Native signature regression tests the exact 20-minute time boundary independently of signature ledger expiration, owner-only revoke after expiry, old-key rejection and replacement rule. No deployed contract source or permission is changed. CI pending.

### Owner maintenance and recovery boundary

If the registry reports unavailable or near-archive state, stop local signing and reconcile existing pending requests first. Use a retained owner identity and the reviewed Testnet RPC to inspect instance/code and persistent context-rule, signer, policy, Used-key and grant entries. Simulate the exact owner-authorized end_session invocation; if RPC returns a restore preamble, review the footprint and fees, then perform a separate owner-approved restoration with the pinned CLI/SDK. Never restore arbitrary client-provided footprint, recreate the account at a different address, reset the budget database, or sponsor an implicit restoration. Re-read all code hashes and original owner, active rule and policy grant after maintenance. The policy expiry uses ledger timestamp and is not extended by restoration. Revoke the expired rule with the owner and use a fresh key for a new grant; retain prior receipts and tombstones. If any rule or Used-key history cannot be verified, keep Auto-sign disabled. Actual archived-instance and persistent-rule restoration with physical owner wallet still requires a signed isolated Testnet proof; no live restoration is claimed here.

## Remediation batch 6 — shared dialog acceptance (candidate)

AS-06: browser regression mounts the actual shared dialog and Stellar adapter with a deterministic lifecycle fixture at desktop and mobile viewport sizes. It checks duration consent reset, grant receipt, expiry with revoke available, owner revoke receipt and invalidation during an outstanding inspection. Revision checks prevent a stale async response from overwriting an invalidated panel. The lifecycle fixture does not replace the real signature and RPC proof; physical Varial approval, deployed sponsor access and full live dialog acceptance remain open. Gno presentation and contract permissions are unchanged. CI pending.

## Remediation batch 7 — operator-controlled private harness (candidate)

AS-05 and AS-06 passed [Protocol 30](https://github.com/ntfound-dev/Growhaven/actions/runs/50935672241) and [Browser Wallet](https://github.com/ntfound-dev/Growhaven/actions/runs/50936175154). AS-07 candidate: update previously disabled local provisioning and loopback service to pinned Protocol 30 artifacts and the existing delegated owner proof. Provisioner requires reviewed core, distinct local disposable owner and configured private funded Relayer, exact WASM hashes and explicit submission confirmation; it initializes a separate durable fee journal before writing private config. Server verifies original journal presence, caps, Testnet network, actual code hashes, owner and dependency bindings, and private Relayer identity. No local sponsor-secret fallback. This is not a deployed service or a public account migration. Physical-wallet verification and durable public hosting still block public activation. CI syntax/fixture checks do not prove the live harness path.

### AS-07 startup gate follow-up

A generated private configuration binds the budget journal to a random journal identifier, network, World, owner, account, sponsor and fee caps. Strict reopen rejects a missing or empty database, mismatched identity, and inconsistent reservation totals rather than recreating the budget. `--check` verifies the private Relayer and account binding and journal without serving or submitting. Offline regression checks these gates. This is local durable accounting, not protection against rollback of an entire previously valid database/configuration pair, or a public sponsor deployment. CI pending.
