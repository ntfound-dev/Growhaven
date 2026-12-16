# Stellar player population benchmark

Runs the actual optimized World, Ranking, Rules, Settlement and Commerce WASM, with settlement/review disabled. Each enrollment call uses a fresh SDK host backed by a shared indexed ledger snapshot source. All committed ledger entries and TTLs remain in the backing store; no rank or Player state is fabricated, and no population reset occurs. Mocked authorization, no network submission. Default per-invocation resource limits and diagnostic metering remain enabled.

Targets: 1,000 / 10,000 / 100,000 / 500,000 / 1,000,000 players, four balanced roles. Each checkpoint measures enrollment CPU/memory/read/write/rent/SDK fee, Player XDR, total ledger entry count, rank queries and production/order probes. Completed checkpoints are marked SCALE_CHECKPOINT. CPU estimates include WASM but not actual signed transaction envelope costs. SDK 26 fees are historical reference rates, not current RPC quotes. No network throughput or simultaneous-player claim. Ledger entries and Player XDR are not total serialized ledger bytes. Backing store RAM and runner time may limit maximum population.

Run locally after building optimized artifacts:
```sh
cd contracts/stellar
stellar contract build --locked --optimize
STELLAR_WASM_DIR="$PWD/target/wasm32v1-none/release" BENCHMARK_PLAYERS=1000 cargo test --locked -p growhaven-stellar stellar_player_scale -- --ignored --nocapture --test-threads=1
```

Dedicated CI builds optimized WASM and runs with a 40-minute execution cap. Partial logs uploaded even on failure. Ordinary CI compiles the ignored test, not the long benchmark.

## Failure investigation

Run 49777635197: failed Budget/ExceededLimit after starter 406; 400 at 112.1 seconds. Run 49780345908: host optimization and disabled diagnostics reduced 400-player time to 14.4 seconds but the same budget error remained. Neither run passed 1K. SDK 26.1.3 invocation_metering.rs resets budget/events/footprint but retains host storage; it also performs host-storage-related work at root invocation completion. A long-lived in-memory host is not representative of a network transaction. Source inspection also shows storage/event resource measurement is conditional on debug mode; turning diagnostics off compromises the completeness of measurements. Restore debug mode and use a fresh Host per invocation, with persisted ledger state and actual WASM instead of re-registering native constructors. No limits raised or disabled. The exact failed budget counter is not proven; new CI must validate the remediation and any actual contract resource failures must remain visible.

References:
- https://github.com/stellar/rs-soroban-env/blob/v26.1.3/soroban-env-host/src/host/invocation_metering.rs
- https://github.com/stellar/rs-soroban-sdk/blob/v26.1.0/soroban-sdk/src/testutils/cost_estimate.rs

Run 49783188953: optimized WASM built, but benchmark panicked with Budget/ExceededLimit in 0.01s before any enrollment progress. Earlier bootstrap registered five WASM contracts in one SDK host via register helpers, so failure was not isolated to a specific operation. Replace bootstrap with explicit separate upload and deploy_v2 invocations, deterministic predicted addresses, persisted state and reciprocal binding assertions. Print setup stage, resources and failing transaction budget; enable backtraces. No resource limits changed. The precise cause of the early panic and successful checkpoint execution still require new CI evidence.

Run 49784427671 isolated the failure to World upload (transaction 5): 100,333,766 instructions, 7,775,399 memory bytes, default SDK CPU ceiling 100,000,000. Ranking, Rules, Settlement and Commerce uploads completed. This is direct evidence of a CPU-budget failure, not a population result. New CI reads actual Testnet compute limits (ConfigSettingContractComputeV0) with network identity and XDR validation, preserves the report and configures both host and per-invocation CPU/memory limits to those verified values; other SDK checks remain enabled. If live limits are insufficient the benchmark must still fail. No unlimited budget or change to production contracts. This SDK 26 host is still not equivalent to protocol 30 RPC simulation or current network cost models.
