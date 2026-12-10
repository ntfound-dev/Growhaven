# Growhaven V0.1.3 — release gate and contract scope

Owner instruction: finish and verify the V0.1.2 frontend first, then update
the SC to V0.1.3. Do not deploy a new realm while frontend acceptance is
unresolved. Preserve main, avoid force pushes and retain existing tests.

## Frontend gate
- Verify Farmer: starter 1 playable field; existing expansion IDs; all 14 crop
  options, water/fertilizer/harvest, weather, treatment animation and tools.
- Verify Rancher: exact owned animal/hive IDs, water/health visuals, real care.
- Verify Chef/Craftsman: role storage, actual typed NFTs, craft/cook transactions,
  repair, carry/store presentation and physical layout.
- Check mobile and desktop browser acceptance and real wallet submissions.
- Existing V0.1.2 supports 24 native land slots with 6 old base slots, so the
  frontend compatibility rule exposes at most 19 new-planting plots.

## V0.1.3 proposed contract changes
1. One starter farmland NFT = one productive plot; paid land NFT = one plot.
   Audit every bound, starter metadata, tutorial, portfolio, batch mask,
   expansion price and crop-recovery/migration path. Never erase old crops.
2. Fence production by Craftsman mints one real fence NFT; ownership-preserving
   installation/removal by Farmer; canonical unique slot association; listing
   and transfer lock while installed. Define audited migration for legacy
   stock/placed fences before enabling new NFT issuance.
3. On-chain equip/unequip for all professional tool NFTs. Validate ownership,
   role, listing, durability; no consumption when unequipped. Existing tool
   IDs/durability survive. Decide the simultaneous equipment policy explicitly.
4. Evaluate migration strategy and verify token/coin balances, titles, listings,
   inventories, production jobs and NFT ownership before any deployment.
   V0.1.2 remains immutable; no implicit in-place upgrade or assumed migration.

These are release requirements, not a deployed contract. Create and audit
a new release package only after the frontend gate is satisfied; update the
frontend ABI/realm and run signed integration tests before switching players.

## Added owner requirements
- [Referral system](v013-referral.md): optional immutable referral at character
  creation, qualification gates, bounded rewards, weekly/all-time ranks,
  backend social verification and anti-abuse review.
- [Leaderboard](v013-leaderboard.md): Farmer, Rancher, Chef, Craftsman,
  Community, Wealth, Weekly Earnings; history, exact personal ranking.
- One combined release only. All rewards, score weights, accounting, social
  verification, migration and equipment policy require review. No separate
  deployment, no automatic token minting, no frontend realm switch.

## Development checkpoint
Unsigned generator `script/prepare-v013-release.py` extends staged V0.1.2
World and Market without modifying legacy sources. Registration-only
candidate module `contracts/v013/referral.gno` is the first implementation;
not built or tested yet. All other SC changes remain open. Manifest explicitly
marks incomplete and broadcast_authorized=false. Do not deploy this candidate.

## Land/equipment checkpoint
Candidate generator now stages [single-base land and typed NFT equipment](v013-land-equipment.md). This is fresh-realm logic only; existing V0.1.2 migration and all VM tests remain open. No deployment.

## Fence checkpoint
[GH_PROPERTY fence NFT candidate](v013-fence.md) adds mint, install, remove, listing and transfer hooks using existing marketplace. 24-owned/12-installed limits are provisional. No VM compile or migration yet.

## Activity checkpoint
`activity.gno` records terminal primary production and bounded referral trade evidence. All qualification, referral rewards and expanded ranks remain disabled pending policy and anti-wash audit. Existing V0.1.2 realm stays unchanged.

## Indexed ranking checkpoint
Candidate `ranking.gno` adds seven order-statistic boards, public identity rows, history, exact personal rank, Wealth and provisional operating cash. No token rewards, approved earnings policy or VM verification. See [Leaderboard](v013-leaderboard.md).

## Referral reward checkpoint
`referral-rewards.gno` adds gated qualification, point/achievement milestones, two referral rank categories and two proposed cosmetic GH_PROPERTY classes. Both public write entry points remain disabled by compile-time constants. No payout, deployment or frontend switch. Final anti-abuse policy, migration and compilation remain blockers.

## Security checkpoint
[Security audit](v013-security-audit.md): server-only social binding primitive, disabled on-chain risk-review gate, replay/expiry checks, candidate verification staging and 1k/10k index fixtures. No live OAuth, configured reviewer, measured gas/storage, migration or deployment. See blockers before enabling reward.

## Extended scale gate
Target sizes now 1k, 10k, 100k and 1M. Temporary `v013-candidate.yml` automatically tests candidate-only source on relevant main pushes, disables itself after all required jobs succeed, and does not deploy. See security audit for workload scope and limitations.

## Migration preflight
[Migration & GROW adoption review](v013-migration-grow-review.md): scope, asset reconciliation, blockers and read-only live inventory. No migration or release authorization.

## Additional owner idea: Character and Cosmetic NFT

[Character & Cosmetic NFT plan](character-cosmetic-nft-plan.md): male/female character models, wardrobe and GROW cosmetic utility. Proposed later release; no V0.1.3 source/scope change without owner approval.
