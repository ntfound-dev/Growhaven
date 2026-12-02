# Growhaven development record

Updated 2 December 2026 (WITA). Internal target 11 December; Gno hackathon deadline 18 December. This is a technical evidence record, not the private Master GDD.

## Architecture

![Production and candidate boundaries](images/development-boundaries.svg)

## Current evidence

| Area | Status | Evidence |
|---|---|---|
| P0 local save / chain boundary | Implemented | Original save key retained; main only |
| P1 Onyx realm v1 | Live | [Realm](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/valley), block 1553154 |
| Public RPC / source verification | Passed | [Public proof](https://github.com/ntfound-dev/Growhaven/actions/runs/46706606137) |
| Launcher / wallet gate | Released | [CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46774573872), [production](https://growhaven-pi.vercel.app/) |
| P1 Adena-signed player actions | Pending physical PC test | Mobile extension did not complete approval; do not count as confirmed |
| P2 profession and escrow | GnoVM passed | [CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46776499991) candidate test step |
| P2 signed two-account integration | Passed locally | [CI 46780157485](https://github.com/ntfound-dev/Growhaven/actions/runs/46780157485); prior loopback-port defect fixed |
| P2 Onyx | Not deployed | Manual workflow prepared; no broadcast |
| P3 village, P4 needs, P5 assets | Not implemented on chain | Roadmap only |

## P2 business loop

Farmer: up to three commercial corn slots. Rancher: up to three animal slots. Other players retain one basic slot per production type. Corn is consumed by feed; collection produces eggs, milk and fertilizer. Fertilizer increases corn yield by one. Values and prices remain provisional. No redeemable token.

| Order phase | Rule |
|---|---|
| OPEN | Buyer Coin locked; bounded terms |
| ACCEPTED | One different account reserves order |
| COMPLETED | Goods and escrow Coin transfer atomically |
| CANCELLED | Buyer cancels OPEN order before deadline |
| EXPIRED | Any account can trigger overdue refund; no repeated payment |

Test plan: two disposable local signers; claim, select role, plant, order, reject self acceptance and delivery without inventory, harvest, deliver, reject replay, feed, collect, reverse fertilizer order, cancel and expire. Expected final Coin balances 27 and 13 (total 40). CI 46780157485 passed the signed integration step.

## Deployment procedure

[Deploy Growhaven to Onyx](https://github.com/ntfound-dev/Growhaven/actions/workflows/deploy-gno.yml) → main → package economy → simulate. Exact commit CI must pass first. Review simulation, then explicitly select deploy if ready. Verify live metadata and read methods; independently verify receipt and source. Existing valley v1 is unchanged. No new secrets required. Do not migrate local or v1 funds. No other chain during this sprint.

## Next gates

1. Signed two-account local CI passed.
2. Test Adena v1 on desktop; save confirmed hashes and state.
3. Review and deploy v2; keep v1 live and separate.
4. Economy adapter and transaction interface prepared; enable only after public proof, then test two public accounts.
5. Public Village and character needs.

## P2 client boundary

The independent `economy-contract.mjs` validates typed inventory/production/order reads and allowlisted call arguments. `economy.mjs` binds one account to one realm, reads ten orders per page and checks receipts. `economy.html` is a development transaction interface; it intentionally stays disabled while `ECONOMY_REALM` is null. No fictional balances, no migration, no launcher changes. Browser fixture tests are not public network proof. Production and order reads can span blocks; the realm enforces current state on delivery. Pending request and hash recovery is tab-scoped across reloads; closed tabs, other tabs and physical wallet testing remain release limitations. Public Village 3D integration is still pending.

## Deployment evidence and transaction recovery

A separate [public V2 proof workflow](https://github.com/ntfound-dev/Growhaven/actions/workflows/public-economy-proof.yml) takes a public committed addpkg hash. It checks the exact intended namespace, transaction bytes/hash, successful execution, live metadata, FarmCount/OrderCount and all four published sources. It performs no signing and never enables the frontend automatically. The hash is not yet available because V2 is not deployed.

The economy client now records a scoped request marker in sessionStorage before signing and replaces it with the wallet-returned hash. Reconnect after refresh restores that marker; known hashes lock writes until a committed receipt is read. Unknown results require manual review of Adena history and fresh chain state, never automatic resend. The marker is not transaction evidence, and cross-tab/closed-tab recovery is not guaranteed. No credentials or balances stored. Latest client fixture tests are distinct from public player transactions.

## Deployment workflow repair (2 December 2026)

[Run 46789554569](https://github.com/ntfound-dev/Growhaven/actions/runs/46789554569) failed before signing: a malformed shell quote and duplicated workflow steps in the CI precondition. No V2 transaction was submitted. The gate is now a standalone shell script that checks exact main SHA, completed successful push CI, and fails closed. CI checks YAML step order, unique signing step, secret boundaries and shell syntax. Retry `economy / simulate` only after the new main commit passes CI; do not rerun the old broken commit.
