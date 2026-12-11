# Growhaven — P0 chain foundation

Baseline: [51d6474](https://github.com/ntfound-dev/Growhaven/commit/51d6474da96947aec1e6c662637549a4e1713f78), [baseline CI](https://github.com/ntfound-dev/Growhaven/actions/runs/46540420675), production alias https://growhaven-pi.vercel.app/. Baseline CI passed; that is not a browser or testnet transaction test.

![Planned boundary between local gameplay and network settlement](images/chain-boundary.svg)

## Evidence and boundaries

| Area | Evidence at baseline |
| --- | --- |
| 3D crop, livestock, storage, shop and building logic | Existing JS modules and automated tests; local simulation |
| Local persistence | Existing `growhaven-3d-v1` browser storage; unchanged |
| Gno | Draft six-plot wheat realm; no verified deployment or wallet |
| EVM | Retired legacy code in Git history; no live 3D EVM adapter |
| Multiplayer | Not verified |
| Mobile / desktop | Existing controls; physical-device regression pending |

## Adapter contract

`gno3d/chain/contract.mjs` establishes an independent, SDK-free boundary. Connect returns an account scope; readFarm returns the authoritative chain snapshot (planned P1 shape: claimed flag, integer Coin/seed/wheat balances and six plot records with readiness in Unix seconds); submit accepts a validated command, and getTransaction queries committed execution. All are asynchronous. The Gno adapter now includes an Onyx RPC transport and Adena wallet request implementation. Its production realm configuration is fixed to the verified Onyx package. Tests use fixtures; live wallet compatibility and RPC browser access are not yet verified. The v1 adapter is now wired to the separate Onyx mode; physical wallet tests are pending. A pending transaction is not confirmation; the transport must validate execution and height before returning a confirmed receipt. A receipt helper is not cryptographic verification. No local Coin, crops or saves are migrated into the chain ledger. No bridges or token issuance.

## Acceptance gates

- P0: baseline review, independent boundary and regression tests, preserve save and 3D rendering. Browser regression remains pending.
- P1: compile and deploy realm, verify chain ID and namespace, sign and confirm claim/plant/water/harvest, query balances, document hashes.
- P2: two accounts, Farmer/Rancher, atomic order settlement, refund and replay tests.
- P3: public village interfaces read authoritative state.
- P4: basic character needs, free recovery, no offline penalty.
- P5: productive assets and other adapters only after validation; no bridge or redeemable rewards in this sprint.

Keep gameplay modules independent of wallet SDKs; add small changes with tests rather than growing game.mjs. English UI, mobile and desktop. The internal design document is not published.

## P1 transport

![Gno transaction flow](images/gno-transaction-flow.svg)

The adapter rejects wrong chain IDs and malformed snapshots, separates pending from committed results, and never writes local save data. Adena requests are subject to wallet approval. The public launcher offers Local play and a separate Onyx mode. See [realm preparation instructions](../gno3d/realm/README.md).

## Network readiness (P1)

[Open the Gno readiness page](https://growhaven-pi.vercel.app/gno3d/network.html) to check the public Onyx RPC and connect Adena without signing a transaction. The displayed wallet balance is native testnet funds reported by the wallet, not Farm Coin. The proposed realm path is derived from the public wallet address; it is not a deployed realm. RPC and wallet tests use fixtures until live device verification is performed. No other chain is being implemented in this sprint. Future chain adapters must keep settlement and ownership isolated by chain, realm and account, without importing wallet SDKs into the gameplay core.

## Signed local transaction gate

`script/gno-local-smoke.sh` uses pinned gnodev and gnokey in CI with ephemeral local-only accounts. It starts a disposable loopback node (`growhaven-ci`), loads the realm, signs calls from two isolated accounts, checks authoritative balances, and rejects duplicate claim, early harvest and repeated watering. This is a local Gno node test, not Onyx deployment evidence. The workflow result is the source of truth; do not mark this gate passed before checking CI.

## Manual public testnet deployment workflow

The manual `Deploy Growhaven to Onyx` workflow uses the repository's existing `GNO_MNEMONIC` environment and checks out main only. Read-only verification is the default; broadcast requires explicitly selecting deploy. Secrets are scoped to one execution step, never committed, and wallet import output is withheld. No public deployment claim is made until a receipt and successful realm read are verified. Other chains remain out of scope.

## Public deployment evidence

Onyx addpkg transaction `bDqtN3TDId6Kkqum4Isi5TB94U3E69E0KhqE7WOcC84=` was committed at height 1553154. [Read-only verification](https://github.com/ntfound-dev/Growhaven/actions/runs/46699562047) reported live metadata and successful FarmCount. The public-proof workflow independently checks the transaction bytes, package status, source files and public path without wallet secrets. Frontend player transactions remain unverified.

The exact published package is [gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/valley](https://onyx.testnets.gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/valley). [Public proof](https://github.com/ntfound-dev/Growhaven/actions/runs/46703134603) verified transaction bytes, live metadata and both published source files. The testnet panel now exposes claim, plant, water, harvest, buy and sell via Adena; pending hashes block further writes and confirmed results trigger a chain refresh. The 3D world has a separate Onyx mode; browser RPC was observed working, but signed Adena player transactions on Onyx are not yet verified.

## P1 — 3D Onyx mode

![Onyx world action boundary](images/onyx-world.svg)

The explicit `?mode=gno` entry uses the existing scene, movement, camera and crop rendering. Only six wheat plots and seed/produce NPC calls are enabled. The state is a read-only visual projection of the authoritative snapshot, not a local save. Pending hashes hide balances and lock actions. Local-only gear, storage, animals and building interactions are hidden or excluded. The player signs through Adena; the deployer secret is not used in the browser. Crop readiness uses the device clock as a display estimate; execution is authoritative on-chain. No optimistic work animation is shown. Browser/device tests and signed public player transactions are still acceptance gates. Use the network panel for diagnostics.

### Adena connection recovery

Connection and account-read requests now have bounded waits (60s and 20s) and actionable errors. The documented ALREADY_CONNECTED response is accepted only after GetAccount returns a valid Onyx account. No signing request is automatically retried or timed out by this patch. Mobile extension popup behavior still requires physical-device verification; RPC success alone does not establish wallet connectivity.

## Launcher and wallet gate

The main menu `/gno3d/` presents independent Local and Onyx modes. Local enters `/gno3d/play.html?mode=local` without wallet approval and keeps the original save key. Onyx uses Adena connection, RPC verification and snapshot read before navigation. A tab-scoped public routing hint is not authentication: the destination calls the wallet account API again, checks the exact account and chain, and reads the realm before importing the 3D scene. Failed verification returns to the menu. The game no longer includes a connection panel; only claim, sync and pending receipt controls remain. No secrets or economic state are stored in the hint. Browser wallet approval and physical device UX are still unverified. Network diagnostics remains separate.

## P2 candidate (not deployed)

`gno3d/realm-v2` is a versioned unified economy candidate, separate from the verified v1 package. It preserves wheat operations and adds Farmer/Rancher capacity, corn/feed/animal/fertilizer production, limited NPC fallback and bounded buy-order escrow. No v1 migration, public deployment, or frontend routing is performed. Pricing, cooldown and supply budgets remain provisional. CI adds GnoVM coverage; signed two-account validation remains the next gate.

## P2 deployment preparation

The existing manual workflow now offers `valley` (v1, default) and `economy` (v2 candidate). Economy simulation/deployment requires a successful CI run for the exact main commit before wallet secrets are used. The same Onyx-only fee caps and duplicate-package guard apply. Verify mode is read-only. See [P2 development record](development-progress.md). No P2 deployment has been sent.

## P2 client preparation

The signed local two-profession test passed in [CI 46780157485](https://github.com/ntfound-dev/Growhaven/actions/runs/46780157485). The new economy adapter is independent of v1, and its production realm is intentionally null. See [economy client guide](economy-client.md) and [development record](development-progress.md). No Onyx V2 transaction or deployment is claimed.
