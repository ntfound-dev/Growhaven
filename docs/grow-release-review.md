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
