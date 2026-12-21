# Growhaven — Stellar contracts

Soroban candidate implementation of the Growhaven game economy. Gno is maintained separately and its Onyx deployment is not changed by this workspace.

## Layout

- `grow/`: OpenZeppelin SEP-41 TGROW, six decimals, 100 million initial issuance; nine allocation caps, vested grants, investor rounds and airdrop campaigns.
- `world/`: OpenZeppelin SEP-50 asset ownership plus four professions, production and internal Coin ledger, marketplace, NFT transfers, Cafe, Workshop, referrals, ranking, quests, staking and gated TGROW settlement.

## Build and verify

```sh
# From the repository root; use Stellar CLI 30.0.1 and the wasm32v1-none target.
bash contracts/stellar/tools/prepare_protocol30.sh
cargo generate-lockfile --manifest-path contracts/stellar/Cargo.toml
cargo test --locked --manifest-path contracts/stellar/Cargo.toml --workspace
cd contracts/stellar
stellar contract build --locked --optimize
```

The development source uses SDK 30.0.0, host 30.0.1, and the pinned local OZ 0.8 port. The dependency preparation step verifies the upstream Git commit and permits only the exact SDK manifest patch. Existing deployed contracts remain unchanged; old build figures below are historical. The port is not an independently audited release.

CI resolves the compatible dependency lock before testing and building. A committed reproducible lockfile, resource simulations and testnet deployment are still required. Last verified baseline: commit dde15c2, Stellar run 49726095092, 41 native tests passed (6 GROW, 35 World), 42,057-byte GROW WASM and 189,782-byte World WASM. The AVL and twelve-pack matrix both passed. Stage-four CI pending.

## Constructor and release gates

GROW requires distinct authorized controller and registrar, and future launch timestamp. World requires `StakeConfig` and `ReviewConfig`. Use Disabled modes for basic gameplay; Token enables constructor-bound staking; TestSettlement enables voluntary funded conversion; TestCommerce adds fixed authorized treasury and test checkout. ReviewConfig::Reviewer requires the reviewer authorization. The test labels do not cryptographically restrict the network; deployment tooling must enforce testnet. No mainnet deployment or external audit has been completed.

## State and economic rules

Character and primary profession permanent; starter title locked. Coin issuance, spending and escrow tracked independently. NFT transfers move productive state and reserve listed capacity. TGROW has no subsequent mint entrypoint; holder burns may reduce circulating supply. Conversion uses a separate voluntary fund, never stake principal; 100 atomic TGROW per Coin and no monthly player quota. Grant releases respect pool caps; investor digest is a reference, not independent payment proof. Nine ranking categories include signed operating cash flow, not inventory-cost profit. Daily reward allocation uses admission ordinal rather than Gno address-ranked AVL; tie order uses character ID.

See [audit baseline](AUDIT.md) for remaining gates. These are candidate contracts, not audited production contracts.

Productive checkout preflight: query `productive_capacity(owner, pack)` before approval; a nonzero shortfall means existing warehouse space must be freed or upgraded. The read only checks stock capacity, not full NFT eligibility or payment authorization. No automatic charge or warehouse expansion. See audit stage three for the full catalog matrix.

Build artifacts include native resource samples, exact WASM bytes and SHA-256 in `build-report.json`. The 128 KiB local screen is conservative, not a live protocol assertion. To fail closed on oversized files before any deployment, run `python3 tools/preflight.py target/wasm32v1-none/release/grow_stellar.wasm target/wasm32v1-none/release/growhaven_stellar.wasm --report build-report.json --strict`. Even a passing screen is not network validation. Native resource samples omit WASM runtime overhead; testnet RPC simulation remains required. No automatic deployment.

Read-only network check: `python3 tools/testnet_limits.py --report testnet-limits.json`. Reads the official testnet RPC network passphrase, protocol and on-chain maximum contract/data-entry sizes. It never signs or submits a transaction. Missing or invalid settings fail closed (`--strict`) and are recorded as unverified in ordinary CI. The local 128 KiB screen remains separate from the network-configured WASM limit; compare actual optimized file sizes with both before deployment.

Stage five: CI 49730098927 passed 42 native tests and optimized both contracts (GROW 36,979 bytes; World 165,609 bytes). RPC returned HTTP 403, and World exceeds the 131,072-byte local size screen. The new mutation ABI returns unit for fifteen formerly full-Player-returning write calls; read `player(owner)` after confirmed writes. Gameplay state and functions are preserved. This is a size-reduction attempt, not a guarantee of passing the size gate. Preflight now reports WASM section sizes and compares verified network size limits when available. `--strict` requires both local and verified network size screens; use `--network-report testnet-limits.json`. Optional HTTPS testnet RPC can be configured with repository variable `STELLAR_TESTNET_RPC_URL` (public endpoint only); no credentials in the URL. Network identity must still match testnet. New CI pending.

Architecture decision: see [dependency audit and staged modularization](ARCHITECTURE.md). First establish the optimized slim-ABI baseline; extract Ranking only if required, then measure before further splitting. Gno untouched.

## Modular World / Ranking
Ranking now builds as `growhaven_ranking.wasm`; World retains score derivation and its public leaderboard facade. World constructor additionally takes the Ranking address. Ranking constructor takes the precomputed World address. Both bind immutably; World verifies the reciprocal binding at creation. Deploy only with a predetermined World contract ID (authorized deployer and salt), then Ranking, then World at that ID. Exact CLI deployment and RPC simulation must be validated before release; no deployment has occurred. Use all three WASM paths in the preflight. Existing World state cannot be migrated by simply pointing an already-deployed contract at Ranking; this is a fresh testnet candidate. See ARCHITECTURE.md.

## Rules contract
The testnet limit was verified at ledger 6275595 (protocol 30): 131,072 bytes per contract. Ranking extraction alone was insufficient (World 160,758 bytes). The new `rules/` crate holds immutable canonical starter, crop, production, equipment, NPC, Cafe nutrition/cap and productive-pack catalogs. World constructor now takes `(stake, review, rank, rules)`; deploy Rules and verify its code hash/version first, then Ranking with predetermined World ID, then World. Include `growhaven_rules.wasm` in preflight. All state-changing validations and assets remain in World. See ARCHITECTURE.md for evidence and security decisions. CI pending.

## Settlement contract
`settlement/` owns GROW staking principal, funded conversion reserve, exact-allowance transfer and payment execution. World constructor is now `(settlement, review, rank, rules)`; Settlement constructor `(bound World, StakeConfig)`. GROW approval spender is `world.settlement_contract()`, NOT the World address. Existing World gameplay entrypoints remain the facade. Direct unstake and funding require owner authorization. Direct stake, convert and pay require World contract authorization. No old custody migration. Include all five WASMs in strict preflight. See ARCHITECTURE.md for why Stellar's 128 KiB WASM limit requires extraction and the new deployment ordering. CI pending.

## Commerce contract
`commerce/` stores order/barter records and validates their lifecycle. World remains the escrow owner and public gameplay facade. World constructor now `(settlement, review, rank, rules, commerce)`; Commerce constructor takes precomputed World ID. Deploy Commerce alongside Ranking and Settlement before World, verify all bindings and code hashes. MarketChanged events now emitted by Commerce. Include all six artifacts in strict preflight. No NFT ownership migration or change to Gno. See ARCHITECTURE.md for verified WASM baseline and rationale. CI pending.

## Latest size audit
See [SIZE_AUDIT.md](SIZE_AUDIT.md) for CI #40 evidence, exact section breakdown, aggregate state and authorization findings, and the staged ABI/production engine strategy. World 149,360 bytes, 47 native tests pass; deployment size gate still fails. No more speculative storage-only splits.

See [ABI.md](ABI.md) for the current pre-deployment module routing map. Stellar route resolver is separate from Gno; real transport integration remains pending.

## Current security and release status (2026-12-16)

The workspace builds six contracts: GROW, World, Ranking, Rules, Settlement and Commerce. World takes constructor-bound Settlement, review configuration, Ranking, Rules and Commerce addresses. Settlement owns the StakeConfig. See ABI.md and ARCHITECTURE.md for the current interfaces; older status notes above are historical. The last verified CI 49775011683 passed 51 tests and all six size screens (World 129,742 B). Subsequent security tests and source-comment cleanup are pending CI.

Use all six artifacts for strict preflight:
```sh
cd contracts/stellar
python3 tools/testnet_limits.py --report testnet-limits.json --strict
python3 tools/preflight.py \
  target/wasm32v1-none/release/grow_stellar.wasm \
  target/wasm32v1-none/release/growhaven_stellar.wasm \
  target/wasm32v1-none/release/growhaven_ranking.wasm \
  target/wasm32v1-none/release/growhaven_rules.wasm \
  target/wasm32v1-none/release/growhaven_settlement.wasm \
  target/wasm32v1-none/release/growhaven_commerce.wasm \
  --report build-report.json --network-report testnet-limits.json --strict
```
This checks file sizes/network identity only; verify deployed hashes, authorization, storage restoration and actual RPC resource limits separately. Testnet Disabled configuration is the recommended initial release. See AUDIT.md for explicit unresolved Sybil, storage and mainnet blockers.
