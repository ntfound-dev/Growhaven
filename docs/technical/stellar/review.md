# Growhaven — Stellar reviewer guide

## Stellar Full Orbit preparation

Testnet core deployed and signed smoke verified, December 17, 2026. Browser gameplay remains pending. The existing Gno game and its historical tests predate this event and are baseline work. The new contribution includes the modular Soroban source, deployment and signed Testnet smoke; browser integration remains pending. See [current status](current-status.md) and [transaction receipts](testnet-verification.md) for exact evidence. Do not present old Gno work as new Stellar work.

Based on the event description supplied by the project owner and the [event listing](https://www.risein.com/programs/stellar-hacks-full-orbit), testnet or mainnet is accepted, the submission deadline is December 29 at 20:00 UTC (December 30 at 04:00 WITA), and judging emphasizes working product (30), innovation (25), market fit (25), and code quality (20). The [official rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules) could not be independently opened during this review; confirm existing-project eligibility, licensing and other conditions with organizers before submission.

| Judging criterion | Evidence and remaining work |
| --- | --- |
| Working product (30) | Five deployed Testnet contracts, signed production and order refund receipts; browser wallet and full demo pending |
| Innovation (25) | Shared 3D game with network-specific authoritative state; cross-profession production and settlement on Soroban |
| Market fit (25) | Players seeking cooperative farming and business simulation; actual user testing and feedback, not projected adoption |
| Code quality (20) | Rust/Soroban modules, authorization and accounting tests, reproducible build, documented storage lifetime and recovery |

| Submission gate | Status |
| --- | --- |
| Existing project and event-period contribution | Organizer confirmation pending |
| Open-source repository | Original software and documentation use [MIT](../../../LICENSE); [standalone artwork and branding](../../../ASSET-LICENSE.md) have separate terms. Organizer confirmation of submission eligibility and asset scope remains pending |
| Stellar testnet contract ID and confirmed transaction hashes | [Verified deployment](current-status.md), [19 receipts / 53 checks](testnet-verification.md) |
| Stellar wallet and real gameplay integration | Signed SDK smoke passes; browser adapter, wallet and auto-sign pending |
| Setup instructions and single demo command | To be verified after implementation |

The architecture is documented in the [Stellar integration plan](architecture.md). The license change is recorded separately in the project changelog. This guide does not authorize token issuance, a bridge, mainnet transactions or Stellar submission. Obtain organizer clarification before committing significant resources.
