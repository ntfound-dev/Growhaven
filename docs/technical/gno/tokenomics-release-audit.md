# Tokenomics release audit

13 December 2026. Internal engineering review, not an independent audit, legal clearance or mainnet authorization. The nine-pool GROW candidate and unified World candidate have separate identities; existing World still imports the historical GROW. Do not initialize a second 100M supply, deploy or enable new transactions until reconciliation and approval.

| ID | Area | Evidence / remaining gate |
| --- | --- | --- |
| S01 | Supply and identity | Fixed candidate allocation sum and single initial mint tests passed; old on-chain supply, registry and liabilities not pinned/reconciled. Critical release blocker. |
| S02 | Vault and custody | Historical vault and signed World stake/order/conversion tests passed; public custody balances and migration unverified. |
| S03 | Vesting | Candidate unit tests passed; preserve historical rights and test signed independent vesting and recipient changes. |
| S04 | Presale and refunds | Onyx-only council and native payment source; no current sale activation, signed candidate refund/custody review still required. |
| S05 | Airdrop | Direct campaign caps, reservation, expiry, replay tested in candidate; eligibility/Sybil and signed claims not certified. Proof mode not implemented. |
| S06 | Investor | Independent rounds, registrar and grant vesting tested; actual funds/evidence, legacy rights and governance remain unverified. |
| S07 | Adaptive rewards | Immutable effective cap and wallet cap tested. Formula, eligibility and proof publishing remain open. No conversion reservation enabled. |
| S08 | Staking and NFT | Signed staking/custody workflow passed; bonus expires at maturity. Historical first-come model reported order sensitivity. Current V016 source uses a separate deferred staking reward book and rank allocation; actual eligibility, economics and public activation remain open. Lamp catalogue compiled, signed pack delivery and placement not verified. |
| S09 | Coin/settlement | Canonical issuance-site audit and signed sponsor settlement tests passed; both candidate public conversion routes closed. Canonical seasonal conversion not implemented. |
| S10 | Ecosystem | Private pure ledger projection tested; no verified external revenue, durable accounting, treasury execution or actual supply-reducing burn. |
| S11 | Frontend | Read-only candidate adapter, legacy signing unchanged. Failed frontend RPC fixture corrected; new CI must pass. Candidate UI, pinned-height read and manual financial acceptance not complete. |
| S12 | Release and operations | Unsigned manifest, source digests, no broadcast. Public preflight, governance/custody, legal and recovery plans open. |

Evidence: [token candidate](https://github.com/ntfound-dev/Growhaven/actions/runs/49107761031), [unified stake](https://github.com/ntfound-dev/Growhaven/actions/runs/49108032708), [lamp compile and existing signed suite](https://github.com/ntfound-dev/Growhaven/actions/runs/49108684792), [closed conversion and signed test fixture](https://github.com/ntfound-dev/Growhaven/actions/runs/49109635732), [fund accounting](https://github.com/ntfound-dev/Growhaven/actions/runs/49110005323). These are historical results for the specified commits, not release certification.

The targeted tokenomics-invariants workflow tests 1k, 10k, 100k and 1M synthetic participant populations, 60 seasons, variable committed caps, wallets and claim rates, plus 365-day normal reward reservations and optional stake bonus sensitivity across three profession mixes. It preserves exact integer arithmetic, separates paid versus outstanding, excludes conversion from recycling, and compares forward/reverse stake claim order. That historical stress model reports bonus ordering disparity rather than declaring profession income parity. It predates the current deferred staking book and is not evidence of a first-come redemption rule in V016. See [staking function reference](contract-api.md#unified-staking-candidate). It is an aggregate model, not a million-player VM execution, transaction throughput test, economic forecast, actual production basket, or proof of human eligibility. No historical benchmark reruns are required.

The [module invariants matrix](invariants.md#conversion-and-token-boundary) links token boundaries to game custody and candidate conversion evidence. S01–S12 remain release gates, not a certification. See [GROW identity and allowances](migration.md#grow-identity-and-allowances).

No release if any critical/high issue remains unresolved. Pin live chain state before migration; resolve canonical token identity, exact old obligations, permission/custody and payout authority; complete remaining signed tests and actual browser acceptance; obtain reviewed policy for percentages and independent audit before any public execution.
