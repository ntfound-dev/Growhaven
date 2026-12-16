# Stellar population benchmark

Runs 1,000, 10,000, 100,000, 500,000 and 1,000,000 cumulative unique players in one native Soroban environment, or up to a selected checkpoint. Each wallet creates a character and selects one of four roles. Real World and modular contract entrypoints are invoked separately, with the SDK's resource limits left enabled. Mocked authorization, no network transactions, no real token transfers.

```sh
BENCHMARK_PLAYERS=1000 cargo test --manifest-path contracts/stellar/Cargo.toml -p growhaven-stellar stellar_player_scale -- --ignored --nocapture --test-threads=1
```

The benchmark is ignored in ordinary CI. The dedicated workflow runs on a benchmark change or manual dispatch; one runner, 40-minute execution cap, partial logs uploaded on failure. Do not report uncompleted checkpoints as passed. No unlimited resource budgets. Large native host state may hit RAM/time limits before one million; that is a benchmark limitation, not proof of on-chain failure.

Metrics: cumulative native CPU instructions, peak invocation memory, bytes written, write entries, SDK fee estimates in stroops (10 million stroops = 1 XLM), Player XDR starter-value totals, rank position/top/tail and four role production/order probes, host wall time and peak RSS. SDK fees use fixed fee assumptions; do not confuse with live RPC minResourceFee, inclusion/congestion or actual WASM execution. Player XDR excludes ledger key/framing and NFT/rank/escrow/contract code. Written bytes are cumulative traffic, not retained disk space. Native host timing is not network TPS or concurrent players. Production probes may modify starter state; aggregate XDR counts are captured at enrollment.

The initial run is intentionally bounded: record actual checkpoints and errors, not extrapolated claims. Live-testnet WASM resource and fee simulations are a separate acceptance gate. Gno and multiplayer benchmarks remain unchanged.

Run 49777635197: compilation passed; native host reported Budget/ExceededLimit after starter 406, with last progress 400 at 112 s. No requested checkpoint passed. The diagnostic trace is disabled only in the long benchmark and the default budget is reset around off-contract XDR measurement; actual per-invocation resource enforcement remains enabled. Host optimization level 2 is used for the benchmark job. This is a harness remediation, not evidence that the contract supports a million players. The full five-checkpoint target and time cap remain unchanged.
