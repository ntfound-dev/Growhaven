# Growhaven scalability plan

Goal: support 1,000 registered players first; one million registered is a long-term design target, not a verified capacity. Concurrent active users, HTTP load and blockchain throughput are distinct.

## Phase 1 — Room partitioning

## 2026-12-03 — Multiplayer scale phase 1

Split anonymous village presence into server-assigned deterministic rooms, 64 by default, 40 visitors per room, with a configurable VILLAGE_ROOM_COUNT (1–32768) and per-room Redis Cluster key tags. The session token remains anonymous; room assignment cannot be overridden by the request. Room ID is returned to the client. Existing leave/TTL/rate limits and bounded response size remain. Changing room count remaps active anonymous sessions; roll out during low traffic. Full rooms still reject joins; automatic overflow/matchmaking and identity-based abuse limits remain future work. Nominal default capacity is 2,560, not guaranteed admission or measured simultaneous network throughput. Added a real Redis fixture with 1,000 resident sessions across 64 rooms, sequential admission and visibility assertions, not a 1,000 concurrent HTTP load test. CI pending. Canonical SC and release manifest unchanged; deployment not performed.

## Capacity arithmetic

At 5-second presence polling, 1,000 active visitors generate about 200 requests/s; one million generate 200,000 requests/s. Sixty-four rooms provide 2,560 theoretical slots; 32,768 rooms provide 1,310,720 theoretical slots, not a service-level commitment. Hash distribution, network RTT, quota, hot rooms, abuse, Redis and Vercel limits may reduce effective capacity. Default sparse rooms can reduce chance encounters at low concurrency; future matchmaking must address occupancy and social grouping. Never use presence as asset authority.

## Remaining phases

- Measure request latency/error/throughput on a staging environment with explicit budget and load limit. Use test identities and non-production Redis. Add overflow allocation, rate limiting, adaptive polling and eventually realtime transport.
- Create a read-only event index with chain height/checkpoint, idempotent ingestion and reconciliation; query current orders and owner history without scanning expired records. Keep chain authoritative.
- Measure on-chain per-action gas, block limits, inclusion time, state growth and storage fees. Model active-player transaction rates; no unproven throughput claims. Batch actions only if atomic, bounded and authorized.
- Revisit shared reward pools (daily 100 Coin / 3 per player), NPC quotas and Sybil resistance. Do not multiply rewards automatically or inflate Coin without explicit economic review.
- Preserve existing immutable realms, user save, asset IDs, single-chain settlement and release manifest. Any canonical source changes require a fresh review, exact CI and simulation before release. No token or bridge expansion authorized.


## Marketplace RPC efficiency — full realm reader foundation

Added server/world-market-reader.mjs: strict allowlisted MarketOrders/MarketBarters/OwnerOrders/OwnerBarters queries to the exact world_full namespace. A page returns at most 25 records with one qeval, validates sparse cursors, participants and item filters, coalesces identical concurrent reads, and bounds per-process cache and pending requests. Default TTL 3 seconds, cache 128 pages, 16 pending distinct queries. No arbitrary qeval, signing, frontend realm switch, or writes. Unit tests mock the RPC transport to verify parser, injection rejection, cache expiry, request deduplication and backpressure; public Onyx compatibility not tested because world_full is not confirmed live. Each page is atomic at the node but multiple pages are not one consistent snapshot. This is a read gateway foundation, not a persistent event index or shared cross-instance cache. CI pending for this commit.


## 2026-12-03 — Bounded active trade obligations

Added fixed per-farm live ID indexes for up to ten buyer orders, three accepted seller orders and ten maker barters. All create/accept/release/deliver/cancel/expire transitions maintain these indexes with the existing escrow counters; missing/duplicate IDs panic rather than silently corrupt the index. ActiveTradeIDs and ActiveTradeState return current obligations (including elapsed unrefunded IDs) with no historical scans, at most 23 entries. ExpireActiveTrades permits any caller to clean up at most three expired obligations belonging to a specified farm; existing single-order expiry/refund rules remain authoritative. Deterministic tests exercise IDs around one million, reuse, release, expiry and exact refunds. This avoids per-player historical scans, not global market history scanning or large-network throughput. Existing historical query formats and reward budgets unchanged; no automatic mint expansion. Reinstated explicit world_full release hold because canonical bytes changed. Fresh CI, gas measurements, Onyx simulation and review required before deployment. Old live realm and saves unchanged. No broadcast.


## 2026-12-03 — Bounded wheat batch transactions

Added PlantBatch, WaterBatch and HarvestBatch using a 12-bit plot mask restricted to owned land and at most three selected plots per transaction; WheatBatchLimit exposes the cap. Each batch validates all selected plots and total seeds, irrigation and harvest capacity before mutation; it reuses the same individual action logic, tool charges, needs decay, daily work, tutorial and score accounting in ascending plot order. No added yield, free actions, Coin issuance or altered economy parameters. Three plots can use three signed transactions for a complete plant/water/harvest cycle instead of nine, a 66.7% reduction in transaction count for that exact workflow, not measured throughput or gas savings. Unit tests compare individual and batch behavior and reject invalid mixed batches, overflow, insufficient storage and replay. Signed loopback integration exercises the three-plot batch under the existing 20M per-call gas limit; exact CI pending. No other crops or activities are batched yet. Release hold remains active pending fresh simulation and source review. Development updates are recorded only under docs/.


## 2026-12-03 — Farmer batch production

Added bounded PlantFarmerBatch, WaterFarmerBatch, FertilizeFarmerBatch and HarvestFarmerBatch for corn, generic vegetables and all six named vegetables. Plant selects a single crop kind and mask; water/fertilize/harvest derive each stored crop kind and may mix crops. At most three licensed slots per transaction, preflight aggregate seeds, secondary business fees, irrigation, fertilizer, maturity and capacity; reuse individual operations and preserve their exact scoring/needs/yield semantics. Tests include insufficient fees, occupied slots, mixed maturity, full warehouse and replay. Signed local fixture uses two corn and one tomato slot with the existing 20M gas cap; pending CI and fresh Onyx simulation. No new reward policy or deployment. No README changes.


## 2026-12-03 — Rancher, Chef and Craftsman batches

Added FeedBatch/CollectBatch, StartRecipeBatch/FinishMealBatch, StartCraftBatch/FinishCraftBatch, and FeedAssetsBatch/CollectAssetsBatch for explicit hen/cow IDs (up to three, trailing zeros only). Existing production functions remain authoritative; aggregate input, warehouse, maturity, license, shared generic/NFT Rancher capacity, secondary fee, listed-asset and ownership checks run before mutation. No changes to recipe prices, yields, Coin rewards or NFT ownership. Added deterministic three-slot and mixed NFT unit tests and signed local business entry point tests; exact CI and measured gas pending. The signed fixture covers one-slot entry points, not maximum batch gas or NFT batch interoperability. No README or live realm changes; release hold remains active.


## 2026-12-03 — Persistent marketplace reconciliation index

Added bounded OrderLedgerPage/BarterLedgerPage canonical reads for full contiguous records, including terminal states, without changing existing filtered pages. Persistent Redis worker stores records, per-kind next-ID checkpoint/revision, open listing, owner and commodity indexes, and a due queue of nonterminal records. Each step reads at most 25 new IDs and revisits four due records; a single atomic Lua compare-and-set applies rows and checkpoint, rejects competing stale workers, and preserves prior checkpoint on RPC failure. The read path is bounded, excludes elapsed open listings, marks results nonauthoritative, and reports checkpoint freshness. Operator entry: `node script/sync-world-market.mjs 1` (1–10 bounded steps) with existing Redis credentials; run only after the new realm is live. Not an event-stream indexer: mutable orders converge through polling, no block-height-consistent snapshot or production scheduling yet. Pending real Redis integration CI, public realm proof, throughput/load testing and frontend wiring. Canonical bytes changed; release hold remains active, fresh simulation required. README untouched.


## 2026-12-03 — Sink-backed reward scaling and index repair

Preserved daily/community/seasonal reward amounts (3/4/6 Coin), eligibility, baseline pools (100/100/300), and per-owner replay protection. Additional rewards may recycle up to distinct lifetime shares of actual Coin spent: daily 25%, community 15%, seasonal 10%. Cumulative recycled counters never reset when a period rolls over, and each pool is bounded to one million reward claims per period (3M/4M/6M Coin). No reserve-funded reward without prior spending; gross issuance still records all payouts and CoinSupply semantics are unchanged. RewardTreasury exposes lifetime spent, recycled by pool, and remaining allowance. This provisional policy is a capped extension of the original budgets, not a guarantee of reward for every user or an inflation-proof economy; NPC purchases/sales, initial grants, first-come allocation and Sybil abuse remain separate balancing questions. Tests cover empty reserve, boundary, independent shares, exhaustion, rollover, replay and conservation. Corrected Redis Lua concatenation (`..` not "+") and padded due queue IDs for deterministic order at equal score; improved CI fixture error reporting. The original integration failed in the Lua commit step; exact updated CI pending. No deployed realm change, README edits or release authorization.


## 2026-12-03 — Load benchmark and compiler repair

CI 47123508799 failed canonical preprocessing because Gno reserves the builtin identifier cap. Renamed the reward ceiling variable without changing policy. Redis index repair and browser tests passed on that commit. Added a loopback HTTP benchmark of the actual presence handler with real CI Redis and a bounded pool of 32 concurrent requests, 1,000 unique sessions, two 1,000-request phases (join and heartbeat), p50/p95/p99 latency, requests/s, error count and room isolation assertions. The fixture uses an injected clock and redis-cli subprocess per operation; no production traffic or public RPC load. Results are CI-runner-specific and do not establish sustained polling throughput, Upstash quotas or real 1,000 simultaneous HTTP connections. Exact new CI pending.

Prior signed local Farmer batch CI [47120145353](https://github.com/ntfound-dev/Growhaven/actions/runs/47120145353) succeeded. Positive-height gas measurements on fc47d55: three-plot wheat PlantBatch 10,299,819, WaterBatch 10,074,462, HarvestBatch 12,841,915; mixed three-slot WaterFarmerBatch 10,556,641, FertilizeFarmerBatch 10,293,687, HarvestFarmerBatch 13,727,180; two-slot corn PlantFarmerBatch 10,514,886 and one-slot tomato 10,553,022. All below 20M local transaction limit. These are historical exact-source measurements, not current gas proof or network TPS. Release hold retained; fresh canonical simulation required. README unchanged.


## 2026-12-03 — Scale/security acceptance review

Loopback HTTP benchmark CI [47124067496](https://github.com/ntfound-dev/Growhaven/actions/runs/47124067496), job 144315515583, succeeded: 1,000 sessions, 32 concurrent requests, 2,000 requests, zero errors. Join 304.67 req/s, p50/p95/p99 100.03/118.86/371.80 ms; heartbeat 261.76 req/s, 119.81/145.67/303.81 ms. Injected clock and redis-cli per request; no sustained production throughput or real public chain load proof. Signed business batch CI [47120633898](https://github.com/ntfound-dev/Growhaven/actions/runs/47120633898) passed at 740fbd4: FeedBatch 10,658,164; CollectBatch 12,812,971; StartRecipeBatch 10,400,857; FinishMealBatch 10,559,845; StartCraftBatch 10,216,063; FinishCraftBatch 10,609,873 gas (one-slot signed fixtures); mixed Farmer HarvestFarmerBatch 13,863,303 gas. Highest observed positive-height local gas 14,851,603 (Harvest). These are previous-source receipts, not latest exact-source maximums.

Security review identified that Redis Lua isolation alone does not undo mutations on runtime errors. Added strict row revalidation before writes/after reads, preflight all six Redis key types and decode all old rows before first write, with corruption rejection tests asserting no earlier row/checkpoint mutation. This reduces predictable partial-write failures; storage failure, eviction, unauthorized Redis access, failover and recovery still require operational controls. Indexer remains nonauthoritative and polling-based; at four revisits per sync it is not a million-active-order freshness solution. Need dedicated durable worker, measured backlog/lag and rate limits; presence anonymous tokens remain susceptible to Sybil/room flooding. Reward recycling remains first-come and provisional; no real-economy anti-Sybil proof. No canonical source changes in this commit, no deployment, no README edits. Final release still requires exact CI, fresh simulation, gas/storage review, and explicit source approval.
