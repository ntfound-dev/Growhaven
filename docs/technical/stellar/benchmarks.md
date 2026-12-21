# Stellar population and resource benchmark — historical SDK 26

Test date: December 16, 2026 (UTC). Sources: [benchmark run 49786301400](https://github.com/ntfound-dev/Growhaven/actions/runs/49786301400), [contract CI 49786301313](https://github.com/ntfound-dev/Growhaven/actions/runs/49786301313), [commit 2199327](https://github.com/ntfound-dev/Growhaven/commit/21993273ef4bde495e46e8588d58aa6e9976dbdf). Harness: [player_scale.rs](../../../tools/tests/benchmarks/stellar/player_scale.rs).

## Results and scope

Optimized WASM ran on a Soroban SDK 26 host, with a new host per transaction, shared BTreeMap ledger state, four balanced professions, mocked authorization and Settlement/Review Disabled. No blockchain transactions or real XLM were involved. Five uploads and deployment of World, Ranking, Rules, Settlement and Commerce succeeded in simulation; bindings were verified. GROW was not deployed in this benchmark. Separate contract CI built six WASM artifacts, passed 54 native tests and deliberately skipped a long benchmark.

| Population | Enrollment transactions | Time | Status |
|---:|---:|---:|---|
| 1,000 | 2,000 | 32.205 s | Complete checkpoint passed |
| 10,000 | 20,000 | 330.811 s | Complete checkpoint passed |
| 70,200 | 140,400 | 2,397.411 s | Last enrollment progress, not a complete checkpoint |
| 100,000 | 200,000 | — | Not reached |
| 500,000 | 1,000,000 | — | Not reached |
| 1,000,000 | 2,000.000 | — | Not reached |

The runner stopped at its 40-minute timeout (exit 124), not a contract panic. Ledger state was not persisted as an artifact; the 70,200 progress cannot be resumed from this run. Do not claim 100K or one million passed enrollments, concurrent players or network TPS.

## Configuration and WASM

Testnet RPC at ledger 6,279,441, protocol 30: 400,000,000 CPU instructions per transaction, 580,000,000 per ledger, 41,943,040 B memory per transaction, 131,072 B WASM, 65,536 B entry and 250 B key limits. The RPC instruction tariff was three stroops per 10,000 instructions, not total transaction cost. The host used these CPU/memory limits and other SDK resource limits; its cost model and semantics remain SDK 26, not protocol 30.

| WASM | Bytes |
|---|---:|
| World | 128,981 |
| GROW | 36,979 |
| Rules | 32,178 |
| Settlement | 12,603 |
| Commerce | 10,883 |
| Ranking | 9,380 |

World upload required 100,339,310 instructions, 13,009,060 B memory and 129,084 B writes. World constructor required 3,786,529 instructions. Remaining World WASM headroom: 2,091 B.

## Measured resources

| Metric | 1K | 10K |
|---|---:|---:|
| Average create CPU | 1,702,558 | 1,702,582 |
| Average starter CPU | 8,525,184 | 10,553,551 |
| Peak starter CPU | 9,651,841 | 12,197,358 |
| Peak starter memory (B) | 4,255,948 | 4,387,526 |
| Peak starter write (B) | 10,452 | 11,764 |
| Peak starter write entries | 28 | 32 |
| Total Player XDR at enrollment (B) | 3,468,000 | 34,680,000 |
| Ledger entries after probes | 18,541 | 185,057 |

| WASM probe, CPU instructions | 1K | 10K |
|---|---:|---:|
| Rank position | 2,602,495 | 3,217,259 |
| Rank top 25 | 25,269,412 | 34,055,048 |
| Rank tail 25 | 24,872,440 | 36,636,637 |
| Farmer plant | 3,207,898 | 3,207,898 |
| Farmer harvest | 3,886,480 | 4,159,778 |
| Rancher water | 3,057,907 | 3,057,907 |
| Rancher feed | 3,053,050 | 3,053,050 |
| Rancher collect | 3,845,472 | 4,133,126 |
| Chef start | 3,282,778 | 3,282,778 |
| Chef collect | 3,009,850 | 3,286,699 |
| Craftsman start | 3,423,581 | 3,423,581 |
| Craftsman collect | 3,142,481 | 3,419,482 |
| Order create | 3,087,467 | 3,105,574 |
| Order cancel | 2,885,087 | 2,885,087 |

At 10K, peak starter CPU uses 3.05% of the Testnet transaction limit, and tail ranking page of 25 uses 9.16%. Simple production probes remain relatively stable; ranking grows. Do not extrapolate safety or costs to larger populations without measurement. Marketplace probes cover create/cancel, not delivery settlement.

## Fees and storage

Historical SDK estimates were 75,485,046 stroops (7.5485 XLM) on average for create at both checkpoints; starter estimates were 115,603,895 stroops (11.5604 XLM) at 1K and 122,148,873 stroops (12.2149 XLM) at 10K. Historical per-player totals were 19.1089 and 19.7634 XLM. These are **not Testnet fee quotes** and must not determine transaction prices. Historical tariffs, rent dominance, non-network ledger sequencing and snapshot/rent accounting on fresh hosts require validation. The 10K rank-position probe reported 105,010,652 stroops, of which 105,002,608 were persistent rent despite write_entries=0. Audit TTL, read-only queries and footprints against actual RPC simulation. Do not infer that this rent was actually charged.

Average starter Player XDR: 3,468 B. Simple projections, not measured results: 100K = 346.8 MB; 500K = 1.734 GB; one million = 3.468 GB. Excludes keys/framing, NFT, indexes, rankings, escrow, nonces, WASM and inventory growth. Cumulative write bytes are not stored size.

## Proposed follow-up — not implemented

1. Keep long population benchmarks manual (workflow_dispatch); use 1K smoke or 10K checkpoints for routine checks. Do not repeat a 40-minute run on every commit.
2. Implement resumable checkpoints every 10K–20K. Persist LedgerKey/LedgerEntry XDR and TTL, ledger info, contract IDs, WASM hashes, resource configuration, transaction sequence, aggregate metrics and last completed population atomically. Use checksummed local files or an indexed database such as SQLite to bound memory. Reject incompatible hashes, schemas, configuration or invariants. Save before a planned timeout; do not rely on upload after hard timeout. Verify resumed state and results against an uninterrupted run. No snapshot exists for this benchmark.
3. For rapid 100K–1M tests, construct deterministic offline ledger/ranking fixtures validated against actual 1K/10K enrollment. Run real WASM position, top/tail, update, production, order and boundary probes. Label results synthetic state benchmarks, not one million successful registrations. Never merge independent shards as a single global ranking.
4. Optimize the harness by avoiding unnecessary Player reads per enrollment, while sampling each role and checking checkpoint invariants. Reuse module caches only through supported host APIs, measure cold versus warm execution and do not conceal costs. This changes testing tools, not gameplay.
5. Validate fees using RPC simulateTransaction on deployed Testnet contracts; record minResourceFee, inclusion fee, authorization/footprint, TTL and ledger. Do not flood the public RPC with one million transactions.

At the last observed rate (70,200 / 2,397.411 s), a linear host-only estimate is about 57 minutes for 100K, 4.74 hours for 500K and 9.49 hours for 1M. It is not a CI cost or scalability guarantee: ranking, storage, memory and I/O can change. Increasing timeout alone wastes CI resources. Preserve 1K/10K evidence, sample larger states, and resume full enrollment only if needed.

## Actual fee verification after deployment

The separate [signed Testnet run 49925789707](https://github.com/ntfound-dev/Growhaven/actions/runs/49925789707) confirmed 19 transactions and 53 assertions, with 5.6894711 Testnet XLM total charged. See [transaction receipts](testnet-verification.md). This four-account sample is not a large-population benchmark. Neither benchmark nor smoke establishes production throughput, external audit or mainnet safety. Do not enable real-value conversion/rewards before Sybil, custody, fee and recovery reviews. Gno remains unchanged.

## Current evidence boundary

The Protocol 30 [signed trade run](https://github.com/ntfound-dev/Growhaven/actions/runs/50721128463) confirmed 26 transactions, 83 assertions, 10.6462841 Testnet XLM in charged fees and World WASM 127,137 B. No new population benchmark was run. The historical synthetic population checkpoints are not current throughput measurements.
