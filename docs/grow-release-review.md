# GROW immutable release review — 2026-12-04

## Verified evidence

- [CI #186](https://github.com/ntfound-dev/Growhaven/actions/runs/47280786272) and [#187](https://github.com/ntfound-dev/Growhaven/actions/runs/47283377926) passed 13/13 jobs.
- [Onyx simulation #1](https://github.com/ntfound-dev/Growhaven/actions/runs/47283378013) at b1d35eb passed with 50,554,671 gas, suggested 53,082,405, estimated fee 53,082 ugnot. Actual storage charge unknown. No transaction broadcast.
- All six current Git blob hashes match the simulation logs. See [manifest](../contracts/release/grow-onyx-simulation.json); it is evidence, not approval. Exact-byte validation rejects tampering and missing/extra files.

## Source review and residual risks

| Area | Source controls | Remaining risk |
|---|---|---|
| Fixed supply | Initialize is controller-only, one-time; 100M GROW minted to realm vault; allocation sum checked; no public mint/burn | Actual initialization and registry receipts not yet available |
| Distribution | Fixed allocation caps, sale grants and vesting, bounded reward/conversion budgets, private ledger | Single immutable bootstrap controller; loss or compromise affects eligibility and scheduling. No proof of independent custody |
| Paid presale | Onyx-only, direct wallet call, exact native payment, one grant per wallet, 2-of-3 accepted council, refund on cancellation/no quorum, accepted treasury and release delay | Council and treasury identities/key independence not verified; irreversible nominations can lock configuration; public presale configuration must remain disabled until separately reviewed |
| Private investor and legacy grant path | Controller can assign capped grants before launch; paid public configuration requires zero existing public grants | Controller can use unpaid public grant mode before paid configuration. Not proof of a paid sale or trustless distribution |
| Reserve / vesting | Accepted recipient, capped monthly release, no arbitrary amount | Fixed recipients cannot be recovered or rotated; custody verification required |
| Premium | Exact price, atomic ownership, locked revenue, no gameplay boosts | Revenue locked; no general withdrawal, no real price guarantees |
| Conversion | Exact canonical World realm caller, per-wallet approved quote, atomic Coin settlement | Live World Full absent; local signed proof only |
| Scalability | AVL for buyer/reward/premium/conversion records, fixed-size pools and bounded proof/pagination paths | No million-wallet benchmark, public TPS or state growth proof |

This is internal static review plus CI/simulation evidence, not independent security certification. The existing token allocation is 40M player rewards, 15M public presale, 5M private investor, 10M developer, 10M liquidity, 10M marketing, 5M treasury, 5M partnership. Do not change monetary design automatically.

## Release sequence (all gates must be reviewed)

1. Review the immutable controller, council, treasury and reserve custody design and production contract completeness. Confirm deployment authorization explicitly.
2. Keep `grow` and `world_full` broadcast holds until authorization. Exact main SHA CI and matching manifest required; re-simulate whenever production bytes change. Proposed gas ceiling to review: 70M (above observed suggested gas; not tested at that cap). Keep storage cap distinct from actual cost.
3. Deploy GROW only after approval, check committed addpkg receipt and exact public source, activate if inert (never resend blindly).
4. Independently verify GROW initialization (100M supply) and registry. Do not configure launch/presale, nominate recipients, move funds or issue rewards as part of deployment.
5. With verified live dependency, simulate exact World Full and review gas/storage, contract audit and signed integration; separate approval for broadcast.
6. Verify World Full live bytes and receipt, then public wallet operations and explicit fresh-state notice before enabling new frontend. Full 3D projection, economic balancing and production load checks remain open.

No new deployment, initialization, wallet transaction, contract-byte change or frontend activation in this update.

## 2026-12-04 — CI #195 settlement acceptance and GROW dependency readiness

[CI #195](https://github.com/ntfound-dev/Growhaven/actions/runs/47299423229) passed 14/14 jobs at `7300cca`. [State-scale signed receipts](https://github.com/ntfound-dev/Growhaven/actions/runs/47299423229/job/144927108538): at 1,000 synthetic farms with 1,000 open orders and 1,000 open barters, committed gas/storage bytes for settlement: CreateOrder 22,418,825/+3,069; AcceptOrder 17,123,419/+257; DeliverOrder 26,737,310/+629; CreateBarter 21,796,221/+3,130; AcceptBarter 20,290,184/+251. DeliverOrder previously failed simulation at 32,693,857; observed gas reduction 18.22%, now 3,262,690 headroom under unchanged 30M cap. Two-wallet balances, replay denials, escrow and Coin conservation passed. Farm-only Claim 24,874,491, Plant 15,402,181, CreateOrder 17,650,653. Synthetic state-size test, not concurrency, 10k farms, lifetime storage or large NFT ledger proof.

All six current GROW production Git blob SHAs still match `contracts/release/grow-onyx-simulation.json` from successful simulation 47283378013; no token source changes. Internal review retains fixed supply and allocation limits, no public mint, one-time controller and recipient configuration; independent custody, recovery/rotation limitations and real wallet/registry behavior remain unresolved. Do not infer permission to broadcast from CI.

Release tooling now distinguishes live but uninitialized (zero supply, no registry key), initialized but unregistered, ready (exact 100M supply in six-decimal base units, expected realm.GROW registry key and registry lookup returning the same fixed supply), and inconsistent state. Ordinary GROW source verification may report an uninitialized or unregistered live realm; World Full simulation requires ready status plus matching listed source before importing the signer. Offline tests cover missing initialization, registry key mismatch, supply mismatch and source mismatch. Inventory workflow is read-only and triggers on the changed audit script; new exact-commit CI and inventory results pending. Source comparison checks listed .gno files, not exhaustive public file enumeration or receipt proof. No deployment, initialization, launch, treasury nomination, presale activation, fee or gas cap change, frontend switch or README update. Both broadcast holds remain active. Actual GROW addpkg storage fee and independent custody approval remain open; once explicitly approved, GROW deployment and initialization/registration must be separate verified steps before World Full simulation.

## 2026-12-04 — Owner-approved manual GROW addpkg preparation

[CI](https://github.com/ntfound-dev/Growhaven/actions/runs/47302617208) passed 14/14 and [read-only inventory](https://github.com/ntfound-dev/Growhaven/actions/runs/47302617119) passed at `d789f1f`. At Onyx height 1,615,934, valley/world live (listed source matches), economy inert, grow/world_full absent. The owner approved continuation of the Onyx GROW deployment sequence. Permit only manual workflow_dispatch main/grow/deploy with the exact six previously simulated production files, unchanged namespace and pinned toolchain, separate exact simulation-manifest blob authorization, current main head and successful exact-commit CI, synced Onyx, live dependencies, correct signer and absent realm. Existing pre-broadcast simulation remains mandatory. Retain tested 160M gas-wanted, configured 1 GNOT fee, maximum 20 GNOT storage deposit (actual storage cost unknown). No mainnet, token initialization, activation, registration, presale, launch, custody configuration, funds transfer, frontend switch or World Full broadcast authorized by this patch. Independent custody and key recovery remain unresolved; testnet addpkg alone does not resolve them. Simulation evidence manifest unchanged; new approval is scoped to addpkg only. Offline tests reject nonmanual invocation, missing/tampered approval and changed source. New CI pending. Owner runs the existing manual workflow only after this commit is green; no dispatch capability available in the current connector. If the receipt is uncertain or package inert, inspect metadata/GPAS and do not resend blindly. No transaction broadcast by this change.
