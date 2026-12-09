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
