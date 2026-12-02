# World realm — contract inventory

![World realm boundary](images/world-realm.svg)

The new versioned `gno3d/realm-v3` candidate combines P2 and selected P3–P5 contract functionality in one authoritative ledger. No changes to previously submitted package source; no automatic balance migration. It is a new feature version, not a workaround for the pending V2 activation. Proposed Onyx package `gno.land/r/g1d6y6zamp3ayya93qwrfnj7yyyp0cflpnauca5v/world` is not yet a live deployment link.

| Module | Responsibility |
|---|---|
| valley.gno / farm.gno | Claim, six wheat plots, snapshots |
| profession.gno | Farmer/Rancher, corn/feed/fertilizer, inventory and NPC quotas |
| market.gno | Quest Board orders, atomic settlement and refunds |
| leaderboard.gno | Top ten per category; seven-day epoch; verified activity; pair-limited trade points |
| needs.gno | Energy, Satiety, Hydration, free rest/sleep/water/basic meal; consume egg/milk |
| assets.gno | Unique hen ID, purchase, feed, collect, transfer while idle |

Read interfaces: FarmCount, Snapshot, Inventory, Production, OrderCount, Order, Leaderboard, Scores, Needs, AssetCount, Asset. Mutating interfaces use realm caller and network time; no client-issued score or arbitrary mint. Same-chain settlement only. No external NFT standard claimed. Existing V2 source remains immutable. No rewards or token/bridge, no role change or Chef/Craftsman yet. Public Village scene and adapter/UI remain separate work. Character needs are informational until balancing; free recovery prevents deadlock. Weekly rank values and hen price/capacity are provisional. Pair limiting does not prevent multi-account abuse.

## Deployment gate

Use the existing manual workflow only after exact main CI passes: package world, simulate first, then deploy only after successful simulation and explicit review. Same Onyx fee/deposit caps and duplicate prevention. Activation may remain pending, as in V2. Verify and independently compare public source and receipt before routing the frontend. No new environment secret. Do not submit the proposed URL as deployed before a real receipt exists.

## Testing

GnoVM inherits P2 tests; adds bounds, consumption, rank rollover, repeat-counterparty suppression and asset ownership/transfer tests. Signed local world smoke extends the P2 two-account loop and checks recovery, leaderboard and owner-only transfer. CI status is authoritative. Public player transactions, physical Adena, activation and UI are not verified.
