# Growhaven Leaderboard — V0.1.3

Status: design and source audit, not implemented in candidate. No deployment.

| Category | Basis | Current V0.1.2 |
|---|---|---|
| Farmer | Harvest and agricultural productivity | Existing, audit |
| Rancher | Animal production | Existing, audit |
| Chef | Food and drink production | Add |
| Craftsman | Tools and finished goods production | Add |
| Community | Trade, barter, quest | Improve |
| Wealth | Actual Coin balance, not GROW | Add; all-time snapshot |
| Weekly Earnings | Net Coin profit in current week | Add |

Wealth follows every actual Coin balance mutation and is not reset weekly.
Clarify spendable vs reserved Coin before implementing. Weekly Earnings:
sales less operational costs, including raw materials and production costs;
exclude Starter Pack and personal transfers; prevent repeated manipulative
transactions. Final accounting basis (cash vs accrued/cost basis), fees,
inventory carryover, capital purchases, barter and GROW exchange treatment
must be set before implementation. Do not count same flow twice.

Each category: top 10, deterministic tie-break, personal rank outside top 10,
username, Player ID, profession, avatar. Competitive weekly reset, previous
winner history, winner achievement; no automatic Coin/GROW mint. Countdown
reflects contract week boundary. Preserve existing score data and migrate
explicitly rather than overwriting legacy arrays.

Current `contracts/world/leaderboard.gno` has three categories, capped
weekly points, bounded Top 10, and trade peer deduplication (10 per week);
it has no Chef/Craftsman/Wealth/net earnings or exact outside-top-10 rank.
Existing epoch is Unix-time / 604800; do not silently change week boundary.
Existing achievements must not collide with new bits. Production score
should be recorded once on successful completion, including batch handling.

## Index and security
Reuse AVL structures where benchmark-supported. Bounded Top 10 alone is
insufficient to maintain exact rank or replace a departing leader when
Wealth/earnings decrease. Use audited ordered score index (with count/rank
support) and cached bounded leaders; avoid scanning all accounts per query.
Audit every production and settlement path, anti-self-trade, anti-wash,
deduplicated batch awards and score limits. Benchmark gas/storage at 1,000
and 10,000 players. Weights, weekly reset semantics and earnings accounting
require explicit final decisions, no invented production scores.

## Checklist
- [ ] Chef score
- [ ] Craftsman score
- [ ] Wealth Leaderboard
- [ ] Weekly Earnings
- [ ] Community scoring audit
- [ ] Weekly winner history
- [ ] Username and Player ID
- [ ] Anti-manipulation audit
- [ ] Gas/storage optimization
- [ ] Benchmark 1,000–10,000 players
- [ ] Frontend: Civic Hall (profession/economy/community tabs, medals 1–3,
  avatar, score/Coin, self rank, reset countdown; mobile and desktop game UI)
- [ ] Final audit and combined SC deployment

Latest owner placement supersedes old Quest Board ranking/referral placeholder:
Civic Hall owns rankings; Home/profile owns personal referral. Quest Board
retains requests, barter and quests. No duplicate ranking panels.

## Production evidence checkpoint
`PrimaryProductionActivity` exposes bounded raw weekly and lifetime completed primary jobs after starter claim, including successful Chef meals/drinks, ordinary Craftsman goods, tool NFT and fence NFT finishes. Single and batch paths use the same terminal hooks. Counts are not approved leaderboard weights and do not modify legacy Scores or rankings. Exact rank index, history, Wealth, Weekly Earnings, Community audit and final score weights remain open.

## Indexed candidate checkpoint
Added an order-statistic AVL index (height and subtree count) for seven categories. Updates remove old score then insert new score, ties by wallet address; exact rank/select without global scans. Top ten rows include public character metadata. Existing Farmer/Rancher/Community scores feed the new index; Chef/Craftsman use provisional one point per successful primary job capped at existing scoreLimit. Archive previous active weekly boards and positive winner counts on rollover/finalization; no rewards or automatic mint. Legacy score ABI kept. Wealth provisionally counts spendable + locked Coin, so reservation/refund alone is neutral. Weekly Earnings is a **candidate cash-basis metric**, not audited profit: NPC supply and produce, settled Coin commodity orders, Cafe and workshop repair, maintenance; excludes capital NFT/land trades, grants, GROW and escrow movements. Input purchases recognized on payment, not consumption; personal consumption separation, provenance/wash trading, fees and all remaining paths must be audited before release. No benchmark gas result; test source covers 1,000 synthetic keys, falling score, ties and exact rank. Candidate tests not run. Migration and frontend pending.

The candidate index now includes Weekly Referral (category 7) and All-time Referral (category 8). Weekly winner history is bounded to Top 10 per completed active week, and winner badge entitlement is nonmonetary. The qualification gate is off, so the boards cannot receive real referral scores yet.

Scale targets extended to 100,000 and 1,000,000 synthetic ranked players (all entries inserted, sampled large-index rank/select checks and falling score promotion). Temporary automated VM CI records runner resource usage. This does not establish concurrent player TPS or signed transaction gas/storage.
