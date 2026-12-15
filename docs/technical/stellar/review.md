# Growhaven — Stellar reviewer guide

## Stellar Full Orbit preparation

Prospective testnet entry, December 15, 2026. The existing Gno game and its historical tests predate this event and are baseline work. The proposed new contribution is a genuine Stellar/Soroban gameplay integration; its implementation, tests, contract ID and transaction evidence must be attributable to the event period. Do not present old Gno work as new Stellar work.

Based on the event description supplied by the project owner and the [event listing](https://www.risein.com/programs/stellar-hacks-full-orbit), testnet or mainnet is accepted, the submission deadline is December 29 at 20:00 UTC (December 30 at 04:00 WITA), and judging emphasizes working product (30), innovation (25), market fit (25), and code quality (20). The [official rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules) could not be independently opened during this review; confirm existing-project eligibility, licensing and other conditions with organizers before submission.

| Judging criterion | Planned evidence (not implemented) |
| --- | --- |
| Working product (30) | Stellar testnet contract, wallet connection, production and trade, confirmed receipts, one-command demo |
| Innovation (25) | Shared 3D game with network-specific authoritative state; cross-profession production and settlement on Soroban |
| Market fit (25) | Players seeking cooperative farming and business simulation; actual user testing and feedback, not projected adoption |
| Code quality (20) | Rust/Soroban modules, authorization and accounting tests, reproducible build, documented storage lifetime and recovery |

| Submission gate | Status |
| --- | --- |
| Existing project and event-period contribution | Organizer confirmation pending |
| Open-source repository | Original software and documentation use [MIT](../../../LICENSE); [standalone artwork and branding](../../../ASSET-LICENSE.md) have separate terms. Organizer confirmation of submission eligibility and asset scope remains pending |
| Stellar testnet contract ID and confirmed transaction hashes | Not available |
| Stellar wallet and real gameplay integration | Proposed |
| Setup instructions and single demo command | To be verified after implementation |

The proposed architecture is documented in the [Stellar integration plan](architecture.md). The license change is recorded separately in the project changelog. This guide does not authorize token issuance, a bridge, mainnet transactions or Stellar submission. Obtain organizer clarification before committing significant resources.
