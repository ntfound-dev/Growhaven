# Growhaven — Stellar reviewer guide

The existing Gno game predates Stellar Full Orbit and is baseline work. New Stellar contributions include modular Soroban contracts, verified Testnet deployment, signed gameplay smoke, separate wallet adapter, role-specific client integration, Public Village, presence, marketplace discovery and NFT display metadata. Do not present historical Gno work as new Stellar work.

## Evidence

[Follow the café demo](cafe-demo.md) to trace a wheat order from the chef’s payment to the farmer’s delivery, then check the final café sale.

| Criterion | Evidence and limits |
|---|---|
| Working product | [Public Stellar Testnet V0.1.6 client](https://growhaven-pi.vercel.app/app/village.html?network=stellar&realm=v013), Protocol 30 world [`CDC2YBMRZXTPPHF4MAVF6FAVXFPGBIJLG23Z3VKOGY6AIXMNUA46JJA6`](https://stellar.expert/explorer/testnet/contract/CDC2YBMRZXTPPHF4MAVF6FAVXFPGBIJLG23Z3VKOGY6AIXMNUA46JJA6) with TGROW TokenTreasury settlement and public Auto-sign for provisioned Smart Accounts, [26 signed Testnet receipts and 83 assertions](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463), passing transport/browser/frontend fixtures; physical-wallet verification pending. Conversion and paid packs remain intentionally gated. No mainnet. |
| Innovation | Shared 3D assets with chain-isolated authoritative state; cooperative production and escrow on Soroban |
| Market fit | Intended for farming/business simulation players; actual user feedback and adoption remain to be measured |
| Code quality | Typed ABI, modular Rust contracts, pinned SDK, authorization/receipt safeguards, reproducible tests and documented resource limits |

## Review procedure

Use [getting started](getting-started.md), [release status](current-status.md) and [transaction evidence](testnet-verification.md). Connect a Testnet wallet, enroll a character, claim a starter and try a production action. Inspect market records and the Public Village. Classic G characters keep manual wallet approval. Public Auto-sign is live on Testnet for provisioned Smart Accounts and covers Rest, Sleep and Drink for 20/30/60 minutes. Other writes still require manual approval. Do not assume browser fixture results prove physical-wallet compatibility.

## Technical reading path

- [Architecture](architecture.md) and [contract responsibilities](smart-contracts.md) explain where authority and game state live.
- [Production](production.md), [economy](economy.md) and [catalog](catalog.md) explain the four professions and their interaction.
- [Wallet integration](wallet.md), [frontend integration](frontend.md) and [API reference](api-reference.md) show how to reproduce client operations.
- [Testnet verification](testnet-verification.md) lists all 26 actual transaction hashes; session and TGROW proofs are separate.

## Submission conditions

The event information supplied by the project owner lists a December 29, 2026 20:00 UTC deadline (December 30 04:00 UTC+8), acceptance of Testnet or mainnet, and judging weights of working product 30, innovation 25, market fit 25 and code quality 20. The [official rules](https://dorahacks.io/hackathon/stellar-hacks-full-orbit/rules) were not independently verified in this documentation update. Confirm eligibility for existing projects and current rules with organizers.

Software and documentation use [MIT](../../../LICENSE); [standalone artwork and branding](../../../ASSET-LICENSE.md) have separate terms. Confirm asset-license scope and event eligibility. [Smart Account Kit and OpenZeppelin Relayer signed recovery proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) succeeded on Testnet in a disposable lab. [TGROW constructor and fixed reserve readback](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766) verified 100 million tokens on a disposable instance. On current Testnet V0.1.6, TGROW TokenTreasury settlement and public Auto-sign for provisioned Smart Accounts are live. Conversion (`convert_coin`) and paid packs (`buy_cosmetic_pack`, `buy_productive_pack`) remain intentionally gated. Permanent NFT metadata URI, physical-wallet settlement, independent audit and mainnet remain open. This guide authorizes no token issuance, bridge or mainnet transaction.
