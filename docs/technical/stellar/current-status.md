# Stellar Testnet release status

## Current release — Protocol 30 (December 21, 2026)

All nine development contracts now use SDK 30.0.0 with the pinned local OpenZeppelin 0.8 port (not independently audited). [CI #10](https://github.com/ntfound-dev/Growhaven/actions/runs/50719451008) passed native and cross-language authorization regression, all nine builds and live network size preflight. Five fresh gameplay contracts were [deployed and verified](https://github.com/ntfound-dev/Growhaven/actions/runs/50720407858). [Signed trade smoke](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) passed 26 transactions and 83 assertions, ledgers 6359991–6360032, total charged 106,462,841 stroops (10.6462841 Testnet XLM). This is a separate world, not an in-place upgrade or a migration of old players.

| Module | Current Testnet contract | WASM (bytes) |
|---|---|---:|
| world | [CATC74L36BCGYLDN3RKKD4RKAMTWMDGXU2WS2LMY2J5MDFJE62Z55PA7](https://stellar.expert/explorer/testnet/contract/CATC74L36BCGYLDN3RKKD4RKAMTWMDGXU2WS2LMY2J5MDFJE62Z55PA7) | 127137 |
| rules | [CCJ7Z7EPGP5CPURXM3RJENRPVTNBJH5CCD3RX5LGXLMMZIKBYJU2WGTR](https://stellar.expert/explorer/testnet/contract/CCJ7Z7EPGP5CPURXM3RJENRPVTNBJH5CCD3RX5LGXLMMZIKBYJU2WGTR) | 31121 |
| ranking | [CB3TUDQCEECKBTQ2BHJ5E2ONETIWVWX3YIE5MWMPE3XSKCC7OH2ICTJT](https://stellar.expert/explorer/testnet/contract/CB3TUDQCEECKBTQ2BHJ5E2ONETIWVWX3YIE5MWMPE3XSKCC7OH2ICTJT) | 9178 |
| settlement | [CBZA7D7LUJYNZM7FOYP6LZ5HMK7STAA5GJABHEQITWZ3D7FUUCUKH6A6](https://stellar.expert/explorer/testnet/contract/CBZA7D7LUJYNZM7FOYP6LZ5HMK7STAA5GJABHEQITWZ3D7FUUCUKH6A6) | 12413 |
| commerce | [CB2SA4FQI6I3WKOHYFR5SHYSEZFB6YQ3NZ2NL5TCIRQ4I7ZMZ6VNDEJ5](https://stellar.expert/explorer/testnet/contract/CB2SA4FQI6I3WKOHYFR5SHYSEZFB6YQ3NZ2NL5TCIRQ4I7ZMZ6VNDEJ5) | 10523 |

The Stellar frontend configuration targets this fresh World. Browser, transport and frontend fixtures passed after the switch; see evidence below. The Vercel production alias is [READY on fa5520f](https://vercel.com/frendicahyow-1676s-projects/growhaven/dpl_6B5WLfm8NpLeHPZ4LaywSSZ51hxd). This verifies hosting and source revision, not physical-wallet acceptance. Existing Onyx progress remains unaffected. Prior Stellar characters, Coin, NFTs and pending journals are not copied or erased. Reconcile historical pending transactions before new writes; do not automatically resubmit. Settlement and review remain disabled. Manual wallet approval remains required in the public game. No mainnet or bridge.

## Verified evidence — current Protocol 30

| Component | Result | Evidence |
|---|---|---|
| SDK 30 core and session contracts | Nine development WASMs; native and cross-language authorization checks | [CI #16](https://github.com/ntfound-dev/Growhaven/actions/runs/50733451111) |
| Gameplay core | Five verified code hashes and reciprocal bindings | [Deployment](https://github.com/ntfound-dev/Growhaven/actions/runs/50720407858) |
| Four professions and marketplace | 26 confirmed transactions, 83 assertions; escrow, delivery, barter, NFT transfer | [Signed smoke](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) |
| Wallet and client | Transport #32, browser wallet #25, frontend integration #40 passed | [Transport](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054429), [Browser](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054442), [Frontend](https://github.com/ntfound-dev/Growhaven/actions/runs/50728054360) |
| Session authorization | Disposable account, delegated owner and internal sponsor; recovery and revocation | [Session proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50723652179) |
| Smart Account Kit and Relayer | Actual recovery signed via Kit 0.11.1 and official Relayer v1.10.0, private Redis, replay/revocation rejection in simulation | [Relayer proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50737161358) |
| TGROW constructor and supply | Confirmed deployment with distinct authorities; 100 million supply and reserve | [Read-only proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50740710766) |

## TGROW — disposable deployment evidence, NOT active currency

- [Contract CDVITAKXKKIAYYXULOO6RBQY327VUQFWGDXRUKDMGMPUBD6LNQ7S5PUD](https://stellar.expert/explorer/testnet/contract/CDVITAKXKKIAYYXULOO6RBQY327VUQFWGDXRUKDMGMPUBD6LNQ7S5PUD)
- [Constructor receipt](https://stellar.expert/explorer/testnet/tx/bb4a616489eb3ee950852c55b7cc844170bc50c6857e137e0c8f6b6c5809f1a3), SUCCESS, ledger 6361927.
- WASM 37,169 bytes; SHA-256 `459e01ff6bda6c81ba6198543ec29a6e82ac3ee80379b9f34d25f21a03ca69cb`.
- Total supply and contract reserve each 100,000,000 TGROW (100,000,000,000,000 base units), six decimals. Code hash, controller, registrar, launch and metadata verified.
- [Constructor CI #3](https://github.com/ntfound-dev/Growhaven/actions/runs/50740437868) submitted successfully but failed afterward on a stale CLI balance argument. The subsequent read-only proof verified that exact receipt and instance, with no additional deployment.

Both authorities were disposable, not retained. This contract must never be wired into the public game. A usable distribution token needs separately controlled persistent authorities, reviewed distribution operations, and a new deployment plan. No grants, public distribution, settlement binding or conversion are enabled.

## Session proof boundaries

The previous [internal sponsor proof](https://github.com/ntfound-dev/Growhaven/actions/runs/50723652179) used these disposable contracts:

| Module | Address | WASM bytes |
|---|---|---:|
| Account | CCR4SFU6AAFALBRVCGUQETXQZOX2ZJNATVJL7MIKKNE6JEAOCT7QXF7P | 29964 |
| Policy | CBVK7KRPMKG3XJ6LZIA3X5QYI5L22ZVHYJIVHZCGOE5JZMPZV57SCGPB | 12881 |
| Verifier | CDNR7CO6TTY7MAFPBVDLYXMHNEB4OPNZLP27ICBTDLZEMUAF7ZBBOMI7 | 1156 |

The later Relayer proof used a new disposable session account with the same reviewed artifacts. The Smart Account Kit digest helper agrees with the internal OZ 0.8 preimage calculation. The sponsor reserves a fee durably, verifies the exact signed envelope and submits through Testnet RPC. Recovery changed player state; wrong-key, replay and revoked-grant simulations were rejected. The session was revoked. The private runner services and keys were removed. This is sign-only Relayer integration, not Channels fee-bump, physical Varial wallet acceptance, general gameplay session permission or persistent sponsor hosting. See [operator guide](../../../labs/stellar-session-policy/relayer/README.md).

## Remaining release gates

- Production alias verified; physical mobile/desktop Varial enrollment, manual signing and trade remain open.
- Public session provisioning, persistent private sponsor service, explicit player consent and durable budget/receipt reconciliation; public Auto-sign stays disabled.
- Persistent TGROW authorities and distribution/settlement audit; conversion stays disabled.
- Real two-device production multiplayer/Redis acceptance, permanent NFT metadata URI, archival/recovery, independent security review and complete visual/gameplay parity.
- No mainnet, bridge or audited-production claim.

The active workspace pins Soroban SDK 30.0.0, Host 30.0.1, CLI 30.0.1 and a dependency-only local port of [OpenZeppelin v0.8.0](https://github.com/OpenZeppelin/stellar-contracts/commit/ddc327eb92d63709436da3a8455f641c2d5476c5). This port has not received an independent audit. World is 3,935 bytes below the 128 KiB screen. Previous SDK 26 addresses, migration checkpoints and earlier measurements remain in [historical evidence](release-history.md), not current configuration. Long scale benchmarks remain manual.
