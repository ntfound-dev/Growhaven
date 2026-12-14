# Persistent state and indexing

Source baseline: [20a0270](https://github.com/ntfound-dev/Growhaven/commit/20a027086ac349b43844794814deffab422516d6). This is a source-level storage reference. The public client targets V013; the V016 assembler modifies the base records and combines settlement with World. Field names below are private implementation details, not a supported external ABI. The Gno VM persists realm state; there is no external SQL inventory database.

## Storage model

```mermaid
flowchart TD
  W[World realm] --> F[Farm table - owner address]
  W --> O[Farm ordinal - ID to owner]
  W --> C[Character profile and name indexes]
  F --> S[Private farm record]
  S --> P[Production slots and care]
  S --> I[Inventory, Coin and needs]
  S --> X[Portfolio, escrow and progression]
  W --> N[GRC721 private ledgers and metadata indexes]
  W --> R[Ranking and referral indexes]
  W --> M[Coin orders and barter]
  U[V016 additional state] --> D[Deferred reward books]
  U --> L[Stake and lamp indexes]
  G[Original external GROW] --> T[GRC20 private ledger and allocations]
```

This is a logical ownership diagram, not a serialized byte layout or a guarantee of physical disk allocation. The V013 Market has independent GROW settlement indexes; V016 stages them in World. The separate nine-pool token candidate does not share the original token ledger.

### Primary records and secondary indexes

| Record / index | Key | Value / role | Source |
| --- | --- | --- | --- |
| farms | Wallet address string | Private pointer to independent farm | [valley.gno](../../../contracts/gno/world/valley.gno) |
| farmIndex | Decimal ordinal string | Owner address | valley.gno |
| characterProfiles | Owner address | Profile with monotonic player ID | [character.gno](../../../contracts/gno/modules/starter/character.gno) |
| characterNames | Normalized username | Owner address | character.gno |
| characterOwners | Decimal player ID | Owner address | character.gno |
| orderTable, barterTable | Decimal record ID | Private order/barter record | valley.gno |
| animalTable | Decimal asset ID | Care and production record | valley.gno |
| propertyKindTable, propertyListingTable | Decimal property ID | Kind and listing terms | valley.gno |
| farmToolRecords | Decimal tool ID | Typed tool state | [v01-farm-tools.gno](../../../contracts/gno/world/v01-farm-tools.gno) |
| listings, sellerCounts | Listing ID / seller | GROW commodity record / count | [market.gno](../../../contracts/gno/settlement/market.gno) |
| growOrders, growOrderIndexes | Order ID / owner | Order record / bounded active IDs | [orders.gno](../../../contracts/gno/settlement/orders.gno) |
| referralRegistrations | Player ID | Parent, registration and reward state | [referral.gno](../../../contracts/gno/modules/progression/referral.gno) |
| referralChildren, referralCounts | Parent:ordinal / parent ID | Child ID / number of registrations | referral.gno |
| rankedBoards | Category index | Root, period and active flag | [ranking.gno](../../../contracts/gno/modules/progression/ranking.gno) |
| rankedHistory, rankedWinnerCount | Category:week / category:owner | Bounded summary / wins | ranking.gno |
| normalDailyBook, stakeDailyBook | Day string | Deferred day record and accounting | [daily-ledger.gno](../../../contracts/gno/unified/daily-ledger.gno), [staking.gno](../../../contracts/gno/unified/staking.gno) |
| growStakes | Owner | Principal, start, unlock | staking.gno |
| Lamp ownership index and records | Owner / lamp ID | One lamp per owner, placement metadata | [lamps.gno](../../../contracts/gno/unified/lamps.gno) |

The private GRC721 ledger remains the ownership authority for activated animal/tool collections. Local portfolio indexes and metadata describe usable state, not independent ownership. See [productive NFT source](../../../contracts/gno/world/productive-nft.gno). The original token keeps its private GRC20 ledger and separate allocation/grant state in [token.gno](../../../contracts/gno/grow/token.gno).

## Farm record and bounded collections

The base farm struct groups Coin, locked Coin, energy, satiety, hydration, profession, tutorial, care, production, inventory, cashflows, warehouse, expansion rights and market activity. It contains both fixed-size arrays and nested feature state. There is also a per-farm barter item map; do not describe the entire contract as using only AVL trees.

The base has fixed owner-side arrays for 10 buyer orders, 3 seller orders, 10 maker barters, 10 trade peers, 72 animal IDs and 24 hive/colony slots. The separate GROW order owner index holds 10 buyer and 3 seller IDs. These are representational or admission bounds, not free starter capacity. Role-specific eligibility and actual owned facilities impose additional limits. The V012 builder extends the base typed tool array from 15 to 18; later builders add fields and grouped progression state. Verify the assembled schema rather than copying base field counts.

Independent records reduce reliance on a single global serialized map. This does not imply constant gas: record size, serialization, reference reachability and tree updates still affect execution and storage. The VM effective-field limit previously affected World assembly; adding root fields requires native compilation and signed tests. Do not reorganize private state merely to make this diagram cleaner.

## AVL indexes

Most ID and address maps use the Gno package gno.land/p/nt/avl/v0. The ranking module implements a separate order-statistic AVL over composite keys. Decimal strings are lookup keys; lexical tree order is not numeric order. Numeric pagination walks explicit ordinals rather than relying on lexicographic key ordering.

For a balanced search tree of N records, single-key search and update require O(log N) comparisons in the algorithmic model; persistent storage and VM gas may have additional costs. Each independent index requires its own state. A profile creation updates more than one tree. No single-index benchmark proves combined capacity for all trees.

### Order-statistic ranking

```go
type rankKeyV013 struct {
    owner address
    points int64
}
type rankNodeV013 struct {
    key rankKeyV013
    left, right *rankNodeV013
    height, size int
}
```

The comparator orders higher points first and breaks ties by ascending owner string. Each node caches height and subtree size. rankFixV013 maintains both after mutation; rankBalanceV013 applies single/double rotations. A score change deletes the previous key, inserts the new key, and updates the farm's category entry. The code checks that an expected old key exists before deletion.

```mermaid
flowchart TD
  A[Score change] --> B[Resolve category and period]
  B --> C{Existing entry in period?}
  C -->|Yes| D[Verify and delete old key]
  C -->|No| E[Insert new key]
  D --> E
  E --> F[Rebalance and fix height and size]
  F --> G[Update farm rank entry]
```

Rank position accumulates the size of skipped left subtrees and their parents. Selection by ordinal compares the requested rank to left subtree size plus one. Both traverse one root-to-leaf path, O(log N) in a balanced tree. Top ten reads perform at most ten ordinal lookups, plus profile/farm reads when identity fields are requested. They do not sort every player.

The inspected ranking module defines nine categories: Farmer, Rancher, Community, Chef, Craftsman, Wealth, Weekly Earnings, Weekly Referral and All-time Referral. Wealth and All-time Referral are lifetime categories (period zero); other categories use weekly epochs. The release-specific UI may expose fewer categories. Weekly rollover saves up to ten owner/points rows and increments a positive-score winner counter, then detaches the old root. No immediate storage refund is guaranteed. Weekly Earnings is cash-basis operating flow, not audited profit. Wealth includes locked Coin, not GROW or NFT valuation.

| Read | Wire format |
| --- | --- |
| RankedLeaderboard(category) | v1, period, up to ten owner/points/playerID/username/gender/appearance/role rows |
| RankedPlayer(owner, category) | v1, period, position, points, participants; position 0 means not entered |
| RankedWeekHistory(category, week) | v1, week, up to ten owner/points rows |
| RankedWins(owner, category) | Integer count; lifetime categories return zero |

Invalid category and absent farm are distinct from a valid empty board. The old Leaderboard/Scores ABI remains a separate compatibility surface.

### Referral indexing

Registration assigns a monotonic character ordinal. An optional parent must already exist and have a lower ID than the child; this excludes cycles under the registration rule. One immutable registration per character is stored even when the parent is zero. The child list uses the composite key parent:ordinal, and the parent count is updated together with registration. No post-registration parent change is exposed by this module.

ReferralHistory walks a bounded ordinal window rather than scanning all players. Invited count is registrations, not qualified referrals. Qualification and reward require additional release-specific checks and review. See [referral API source](../../../contracts/gno/modules/progression/referral.gno).

## Pagination contract

| Function | Cursor | Page bound | Semantics |
| --- | --- | ---: | --- |
| FarmPage(start, limit) | 1-based farm ordinal | 25 | v1, next, owner addresses |
| CommodityStockPage(item, start, limit) | 1-based farm ordinal | 25 | v1, next, available, escrow, installed, scanned |
| Listings(start, limit) | 1-based listing ID | 25 | v1, next, newline-separated open unexpired rows |
| GrowOrders(start, limit) | 1-based order ID | 25 | v1, next, newline-separated open unexpired rows |
| ReferralHistory(owner, cursor, limit) | Number of child entries already visited; initial 0 | 25 | v1, total, next, child rows |
| ActiveGrowOrders(owner) | None | 10 buyer + 3 seller IDs | v1, buyer IDs, seller IDs |

Sources: [market page range](../../../contracts/gno/world/market.gno), [production reads](../../../contracts/gno/world/production.gno), [settlement market](../../../contracts/gno/settlement/market.gno), [orders](../../../contracts/gno/settlement/orders.gno).

For a page of P IDs, indexed record lookups are O(P log N) in the balanced-tree model. Filters can return fewer rows than the scanned ID window. A page containing no matching active orders is not necessarily the end. Continue using returned next; zero is terminal. Cursor semantics differ between ReferralHistory and ID pages. Do not reuse one parser for all schemas.

Example: request Listings(1, 25), then use the returned next ID even if all 25 inspected records are closed. Stop on next=0, invalid schema, or a defined request budget. Public pages expose current mutable state; without a verified fixed-height read, a multi-page walk is not an atomic snapshot. Refresh quotes immediately before signing. Full aggregation across every page is still O(N log N) in this model and should not be placed in the scene update loop.

## Deferred daily reward storage (V016)

Each book indexes day records. A record holds participant and paid order-statistic trees, allocation metadata, remaining budget and closed/compacted flags. Normal and stake books have separate reserve and outstanding counters. Participants are inserted once; closing a day freezes the allocation. Claims validate membership, non-redemption and balance headroom, reduce remaining/outstanding and record the paid key even for a zero award. The caller credits exactly the returned entitlement.

```mermaid
stateDiagram-v2
  [*] --> Open: First eligible participant
  Open --> Closed: Day changes and checkpoint
  Closed --> Closed: Individual claims
  Closed --> Compacted: All claimed and retention elapsed
  Compacted --> [*]: Tombstone retained
```

Compaction requires a closed day at least 30 days old, remaining=0, and paid and participant tree sizes equal the allocated participant count. Unclaimed rights are retained indefinitely, including the need to record zero-award claims before compaction. Both trees are detached only after those checks; the small day record remains to reject replay. Cumulative recycled reservation is not reset or made spendable again. There is no promise of immediate VM storage recovery. This is a deliberate entitlement-preservation tradeoff that can retain state if participants never claim.

## Storage invariants and maintenance

| Invariant | Required relationship |
| --- | --- |
| ST01 | Farm ordinal resolves to its independent farm owner record |
| ST02 | Character ID, owner and normalized-name index agree |
| ST03 | Rank subtree height and size remain correct after insert, delete and rotation |
| ST04 | One active rank key per owner/category/period; stored score matches tree key |
| ST05 | Referral child ordinal resolves to a registration with the same parent; parent ID is lower |
| ST06 | Active order indexes agree with actual buyer/seller and lifecycle; no duplicate index slot |
| ST07 | NFT portfolio and metadata agree with issuing private ledger; no alternate owner authority |
| ST08 | Deferred paid keys are a subset of participants; remaining and outstanding do not underflow |
| ST09 | Compacted day has no outstanding entitlements and retains replay protection |
| ST10 | V016 GROW custody covers conversion reserve + order liability + stake principal |

These are source-derived review properties, not a newly executed formal verification suite. Use [security](security.md), [contract API](contract-api.md), [performance evidence](performance.md) and the exact release tests before changing storage. Do not assume testnet state can be copied into another immutable namespace.
