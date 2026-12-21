# Growhaven — Stellar contracts

Protocol 30: SDK 30.0.0, Host 30.0.1, CLI 30.0.1 and pinned local dependency-only OpenZeppelin 0.8 port. The port is not independently audited. See [current verified release](../../docs/technical/stellar/current-status.md). Gno remains independent.

| Crate | Responsibility | WASM bytes |
|---|---|---:|
| World | Identity, production, Coin, NFT and escrow | 127137 |
| Rules | Catalogs and production rules | 31121 |
| Ranking | World-bound ranking | 9178 |
| Commerce | Order/barter lifecycle | 10523 |
| Settlement | Token custody, deployed Disabled | 12413 |
| Grow | SEP-41 reserve and bounded distribution | 37169 |

Five core gameplay contracts deployed; TGROW is a separately verified disposable proof, not active currency. Three additional WASMs belong to the session lab.

## Build and verify

```sh
# From the repository root; use Stellar CLI 30.0.1 and the wasm32v1-none target.
bash contracts/stellar/tools/prepare_protocol30.sh
cargo generate-lockfile --manifest-path contracts/stellar/Cargo.toml
cargo test --locked --manifest-path contracts/stellar/Cargo.toml --workspace
cd contracts/stellar
stellar contract build --locked --optimize
```

[Protocol 30 CI #16](https://github.com/ntfound-dev/Growhaven/actions/runs/50733451111) passed. CI generates the dependency lock; use exact reviewed artifact hashes for deployment. World fits 131072 bytes with 3935 bytes headroom.

## Constructor and ABI

World binds settlement, review, rank, rules and commerce. Deploy Rules, Ranking, Settlement (Disabled), Commerce, then World using predetermined IDs; verify reciprocal bindings and exact hashes. Settlement owns StakeConfig. TGROW requires distinct controller and registrar, future launch, non-root recording followed by signed enforced simulation. No public conversion or review activation.

World exposes numeric `execute(actor, opcode, args: Vec<Val>)`; 69 enabled and 9 disabled logical mutation routes in the client. Character and profession are permanent after selection; Coin and tokens separate; productive NFTs and escrow authoritative on-chain. No automatic migration, mint or reserve withdrawal. Productive capacity check is not proof of complete purchase eligibility.

## Strict preflight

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

See [ABI](ABI.md), [architecture](ARCHITECTURE.md), [audit](AUDIT.md), [size audit](SIZE_AUDIT.md) and [deployment guide](../../docs/technical/stellar/deploy-testnet.md). No mainnet or independent audit claim.
